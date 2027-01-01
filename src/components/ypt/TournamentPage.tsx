import { cache, type ReactNode } from "react"
import { notFound, redirect } from "next/navigation"
import { session } from "@/api/oidc/server"
import { tournament } from "@/api/ypt/server"
import {
  basePath,
  degreeLabels,
  owns,
  problemName,
  teamTableTitles,
  type DiplomaDegree,
  type Kind,
  type TeamName,
} from "@/api/ypt/model"
import { aboutBlocks, card, logs, problemCard, qualification, teamScore } from "@/api/ypt/adapters"
import TournamentCard from "@/components/tournaments/TournamentCard"
import TournamentsPageTabs from "@/components/tournamentPage/TournamentsPageTabs"
import TeamInTournamentPage from "@/components/tournaments/TeamInTournamentPage"
import TeamLogsList from "@/components/tournamentPage/teamLogs/TeamList"
import ProblemCard, { ProblemCardContent } from "@/components/problems/ProblemCard"
import { FinalGrid } from "@/components/tournamentPage/FinalTable"
import { ResultsGrid } from "@/components/tournamentPage/ResutsTable"
import { FightNavigation } from "@/components/tournamentPage/FightsPage/FightNavigation"
import { FightCard, Schedule } from "./Fights"
import { Admin } from "./Admin"
import { TournamentAbout } from "./TournamentAbout"
import Link from "next/link"

export type Route = { id: string; path?: string[] }
const degreeColors: Record<DiplomaDegree, string> = {
  FIRST_DEGREE: "text-[#956900] dark:text-[#ffd24d]",
  SECOND_DEGREE: "text-[#687381] dark:text-[#c4ccd7]",
  THIRD_DEGREE: "text-[#a45120] dark:text-[#e79b68]",
}
// The layout and the current tab share one request, including the initial render.
const loadTournament = cache(async (kind: Kind, id: string) => {
  if (!/^\d+$/.test(id)) notFound()
  const t = await tournament(kind, id)
  if (!t) notFound()
  const fourthRound = t.fightGroups.find((group) => group.title === "4-й отборочный бой")
  return { t, fourthRound }
})

export async function TournamentLayout({ kind, id, children }: { kind: Kind; id: string; children: ReactNode }) {
  const [{ t, fourthRound }, user] = await Promise.all([loadTournament(kind, id), session()])
  const owner = owns(user?.profile, t.globalID)
  const data = card(kind, t)
  return (
    <>
      <div className="pt-5">
        <TournamentCard tournamentCard={data} isExtended isCreate={false} />
      </div>
      <TournamentsPageTabs
        tournamentCard={data}
        isAdmin={owner}
        hasFourthRound={kind !== "russian-spt" && !!fourthRound}
      />
      <div className="bg-bg-alt text-text-main h-fit w-full rounded-2xl p-1">{children}</div>
    </>
  )
}

export async function TournamentAdmin({ kind, id }: { kind: Kind; id: string }) {
  const [{ t }, user] = await Promise.all([loadTournament(kind, id), session()])
  if (!owns(user?.profile, t.globalID)) notFound()
  return <Admin kind={kind} tournament={t} />
}

export async function TournamentPage({ kind, route: { id, path = [] } }: { kind: Kind; route: Route }) {
  const base = basePath(kind, id)
  if (!path.length) redirect(base + "/info/about")
  const { t, fourthRound } = await loadTournament(kind, id)
  const tab = path.join("/")

  const heading = "mt-3 mb-5 w-full text-center text-2xl font-bold"
  if (tab === "info/about") return <TournamentAbout blocks={aboutBlocks(t.informationText?.trim() || t.description)} />
  if (tab === "info/problems")
    return (
      <>
        <h1 className={heading}>Задачи на турнире</h1>
        <div className="flex flex-col gap-4">
          {[...t.problems]
            .sort((a, b) => a.problemNumber - b.problemNumber)
            .map((p) => (
              <ProblemCard key={p.problemID} standalone problem={problemCard(kind, p)} isEditable={false} />
            ))}
          {!t.problems.length && <p className="p-5 text-center">Пока нет задач</p>}
        </div>
      </>
    )
  if (tab === "info/teams" || /^team\/\d+$/.test(tab)) {
    const teams = tab === "info/teams" ? t.teams : t.teams.filter((x) => x.id === tab.split("/")[1])
    if (tab !== "info/teams" && !teams.length) notFound()
    return (
      <>
        {tab === "info/teams" && <h1 className={heading}>Команды, принимающие участие в турнире</h1>}
        <div className="flex flex-col gap-2">
          {teams.map((team) => (
            <div key={team.id} className="border-border rounded-2xl border px-3 py-3 md:px-10">
              <TeamInTournamentPage
                mainData={{ id: Number(team.id), name: team.title }}
                members={team.members}
                locations={tab === "info/teams" ? team.locations : undefined}
              />
              {team.problems && (
                <section className="border-border text-text-main border-t py-4 text-center">
                  <h2 className="mb-3 text-lg font-semibold">Выбранные задачи</h2>
                  {team.problems.length ? (
                    <ul className="flex flex-wrap justify-center gap-2">
                      {[...team.problems]
                        .sort((a, b) => a.problemNumber - b.problemNumber)
                        .map((p) => (
                          <li key={p.problemID} className="bg-hover rounded-xl px-3 py-2 wrap-anywhere">
                            {problemName(p)}
                          </li>
                        ))}
                    </ul>
                  ) : (
                    <p>Команда пока не выбрала задачи</p>
                  )}
                </section>
              )}
            </div>
          ))}
        </div>
      </>
    )
  }
  const titles = teamTableTitles(kind, t.teams)
  const teamName: TeamName = (team) => titles.get(team.id) ?? team.title
  if (tab === "results/team") {
    const diplomas = new Map<number, ReactNode>()
    if (kind === "russian-spt") {
      for (const { id, tournamentResult } of t.teams) {
        if (!tournamentResult) continue
        diplomas.set(
          Number(id),
          <span className={`text-sm font-bold whitespace-nowrap ${degreeColors[tournamentResult]}`}>
            {degreeLabels[tournamentResult]}
          </span>,
        )
      }
    }
    return (
      <>
        <FinalGrid
          base={base}
          diplomas={diplomas}
          data={{ teams: t.finalStageResults.map((row) => teamScore(row.finalFightResult, teamName)) }}
        />
        <ResultsGrid base={base} table={qualification(t, teamName)} diplomas={diplomas} />
        <Link href={"/scoring-rules/"} className="inline-block">
          <div className="text-text-main hover:text-text-hover flex cursor-pointer items-center gap-2 px-5 py-4 font-bold transition-colors">
            <p className="">Прочитать про корректность подсчета результатов</p>
            <svg
              stroke="currentColor"
              fill="currentColor"
              strokeWidth="0"
              viewBox="0 0 630 512"
              className="text-main size-7 sm:size-4"
              height="1em"
              width="1em"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M432,320H400a16,16,0,0,0-16,16V448H64V128H208a16,
                    16,0,0,0,16-16V80a16,16,0,0,0-16-16H48A48,48,0,0,0,0,
                    112V464a48,48,0,0,0,48,48H400a48,48,0,0,0,48-48V336A16,16,0,0,0,432,
                    320ZM488,0h-128c-21.37,0-32.05,25.91-17,41l35.73,35.73L135,320.37a24,24
                    ,0,0,0,0,34L157.67,377a24,24,0,0,0,34,0L435.28,133.32,471,169c15,15,41,
                    4.5,41-17V24A24,24,0,0,0,488,0Z"
              />
            </svg>
          </div>
        </Link>
      </>
    )
  }
  if (tab === "results/teamlogs")
    return (
      <TeamLogsList
        logs={logs(kind, t, teamName)}
        fightsList={t.fightGroups.map((g) => ({ id: Number(g.id), name: g.title }))}
        isYNT={false}
      />
    )
  if (tab === "fights/selectedtasks" && fourthRound) {
    const assignments = fourthRound.fights.flatMap((fight) => fight.fightResults)
    return (
      <>
        <h1 className={heading}>Задачи на 4-й бой</h1>
        <div className="flex flex-col gap-4">
          {assignments.map(({ team, reportedProblem }) => (
            <section key={team.id} className="border-border grid rounded-2xl border md:grid-cols-[30%_1fr]">
              <h2 className="border-border flex items-center justify-center border-b p-4 text-center text-xl font-medium wrap-anywhere md:border-r md:border-b-0">
                {teamName(team)}
              </h2>
              <div className="min-w-0 p-4 wrap-anywhere">
                {reportedProblem ? (
                  <ProblemCardContent standalone problem={problemCard(kind, reportedProblem)} isEditable={false} />
                ) : (
                  <p>Задача пока не выбрана</p>
                )}
              </div>
            </section>
          ))}
          {!assignments.length && <p className="p-5 text-center">Команды на 4-й бой ещё не назначены</p>}
        </div>
      </>
    )
  }
  if (tab === "fights")
    return (
      <FightNavigation
        schedule={{
          team: <Schedule teamName={teamName} groups={t.fightGroups} base={base} />,
          jury: <Schedule teamName={teamName} groups={t.fightGroups} base={base} jury />,
        }}
      />
    )
  const group = t.fightGroups.find((g) => tab === "fights/" + g.id)
  if (group)
    return (
      <div className="flex flex-col gap-4">
        <h1 className={heading}>{group.title}</h1>
        {group.fights.map((f, i) => (
          <FightCard teamName={teamName} key={f.id} fight={f} index={i} base={base} />
        ))}
        {!group.fights.length && <p className="pb-6 text-center">Бои ещё не назначены</p>}
      </div>
    )
  for (const g of t.fightGroups) {
    const i = g.fights.findIndex((f) => tab === "fights/fight/" + f.id)
    if (i >= 0) return <FightCard teamName={teamName} fight={g.fights[i]} index={i} base={base} details />
  }
  notFound()
}

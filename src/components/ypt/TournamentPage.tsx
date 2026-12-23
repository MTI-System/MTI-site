import { notFound, redirect } from "next/navigation"
import { session } from "@/api/oidc/server"
import { tournament } from "@/api/ypt/server"
import { basePath, owns, problemName, type Kind, type Tournament } from "@/api/ypt/model"
import { aboutBlocks, card, logs, problemCard, qualification, teamScore } from "@/api/ypt/adapters"
import TournamentCard from "@/components/tournaments/TournamentCard"
import TournamentsPageTabs from "@/components/tournamentPage/TournamentsPageTabs"
import TeamInTournamentPage from "@/components/tournaments/TeamInTournamentPage"
import TeamLogsList from "@/components/tournamentPage/teamLogs/TeamList"
import ProblemCard from "@/components/problems/ProblemCard"
import { FinalGrid } from "@/components/tournamentPage/FinalTable"
import { ResultsGrid } from "@/components/tournamentPage/ResutsTable"
import { FightNavigation } from "@/components/tournamentPage/FightsPage/FightNavigation"
import { FightCard, Schedule } from "./Fights"
import { Admin } from "./Admin"
import { TournamentAbout } from "./TournamentAbout"

export type Route = { id: string; path?: string[] }
export async function TournamentPage({ kind, route: { id, path = [] } }: { kind: Kind; route: Route }) {
  if (!/^\d+$/.test(id)) notFound()
  const base = basePath(kind, id)
  if (!path.length) redirect(base + "/info/about")
  const [t, user] = await Promise.all([tournament(kind, id), session()])
  if (!t) notFound()
  const owner = owns(user?.profile, t.globalID)
  const tab = path.join("/")
  if (tab === "admin") {
    if (!owner) notFound()
    return <Admin kind={kind} tournament={t} />
  }
  const data = card(kind, t)
  return (
    <>
      <div className="pt-5">
        <TournamentCard tournamentCard={data} isExtended isCreate={false} />
      </div>
      <TournamentsPageTabs tournamentCard={data} isAdmin={owner} />
      <div className="bg-bg-alt text-text-main h-fit w-full rounded-2xl p-1">{content(t, base, tab)}</div>
    </>
  )
}
function content(t: Tournament, base: string, tab: string) {
  const heading = "mt-3 mb-5 w-full text-center text-2xl font-bold"
  if (tab === "info/about") return <TournamentAbout blocks={aboutBlocks(t.informationText?.trim() || t.description)} />
  if (tab === "info/problems")
    return (
      <>
        <h1 className={heading}>Задачи на турнире</h1>
        <div className="flex flex-col gap-4">
          {t.problems.map((p) => (
            <ProblemCard key={p.problemID} standalone problem={problemCard(p)} isEditable={false} />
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
              <TeamInTournamentPage mainData={{ id: Number(team.id), name: team.title }} members={team.members} />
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
  if (tab === "results/team")
    return (
      <>
        <FinalGrid base={base} data={{ teams: t.finalStageResults.map((row) => teamScore(row.finalFightResult)) }} />
        <ResultsGrid base={base} table={qualification(t)} />
      </>
    )
  if (tab === "results/teamlogs")
    return (
      <TeamLogsList
        logs={logs(t)}
        fightsList={t.fightGroups.map((g) => ({ id: Number(g.id), name: g.title }))}
        isYNT={false}
      />
    )
  if (tab === "fights")
    return (
      <FightNavigation
        schedule={{
          team: <Schedule groups={t.fightGroups} base={base} />,
          jury: <Schedule groups={t.fightGroups} base={base} jury />,
        }}
      />
    )
  const group = t.fightGroups.find((g) => tab === "fights/" + g.id)
  if (group)
    return (
      <div className="flex flex-col gap-4">
        <h1 className={heading}>{group.title}</h1>
        {group.fights.map((f, i) => (
          <FightCard key={f.id} fight={f} index={i} base={base} />
        ))}
        {!group.fights.length && <p className="pb-6 text-center">Бои ещё не назначены</p>}
      </div>
    )
  for (const g of t.fightGroups) {
    const i = g.fights.findIndex((f) => tab === "fights/fight/" + f.id)
    if (i >= 0) return <FightCard fight={g.fights[i]} index={i} base={base} details />
  }
  notFound()
}

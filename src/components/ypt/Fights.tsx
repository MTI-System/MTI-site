import Link from "next/link"
import {
  canScore,
  performers,
  callLabels,
  fightTime,
  roomName,
  fullName,
  jurorLabel,
  problemName,
  webLink,
  roles,
  type Fight,
  type Group,
  type TeamName,
} from "@/api/ypt/model"
import { FightGrid } from "@/components/tournaments/FightTable"
import { teamScore } from "@/api/ypt/adapters"
import { ActionPanels } from "./ActionPanels"
import { JuryRoster } from "./JuryRoster"

function ScheduleStart({ fights }: { fights: Fight[] }) {
  const start = fights[0]?.startTime
  const common = start && fights.every((f) => f.startTime === start)
  if (!fights.some((f) => f.startTime)) return null

  return (
    <span className="text-text-alt mt-1 flex flex-wrap justify-center gap-x-4 text-sm font-normal">
      {common ? (
        <time dateTime={start}>Начало · {fightTime(start)}</time>
      ) : (
        fights.map((f, index) =>
          f.startTime ? (
            <time key={f.id} dateTime={f.startTime}>
              {roomName(index)} · {fightTime(f.startTime)}
            </time>
          ) : null,
        )
      )}
      <span>(локальное время)</span>
    </span>
  )
}

function Room({
  fight: f,
  base,
  index,
  detailsLink = false,
}: {
  fight: Fight
  base: string
  index: number
  detailsLink?: boolean
}) {
  return (
    <div className="flex flex-col items-center gap-2 p-2 text-center">
      <div className="hover:text-accent-primary flex items-center justify-center gap-2">
        <Link className="font-semibold" href={base + "/fights/fight/" + f.id}>
          {roomName(index)}
        </Link>
        {detailsLink && (
          <Link href={base + "/fights/fight/" + f.id} className="inline-block">
            <svg
              stroke="currentColor"
              fill="currentColor"
              strokeWidth="0"
              viewBox="0 0 630 512"
              className="size-5 pb-1"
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
          </Link>
        )}
      </div>
      {f.startTime && <time dateTime={f.startTime}>{fightTime(f.startTime)} (локальное время)</time>}
      <div className="text-accent-primary flex justify-center gap-4">
        {webLink(f.meetLink) && (
          <a target="_blank" rel="noopener noreferrer" href={webLink(f.meetLink)}>
            Видеовстреча
          </a>
        )}
        {webLink(f.boardLink) && (
          <a target="_blank" rel="noopener noreferrer" href={webLink(f.boardLink)}>
            Доска
          </a>
        )}
      </div>
    </div>
  )
}
export function Schedule({
  groups,
  base,
  teamName,
  jury = false,
}: {
  groups: Group[]
  teamName: TeamName
  base: string
  jury?: boolean
}) {
  return (
    <div className="text-text-main flex w-full flex-col gap-2.5">
      {groups
        .filter((g) => g.fights.length)
        .map((g) => (
          <details key={g.id} className="border-border overflow-hidden rounded-xl border">
            <summary className="hover:bg-hover cursor-pointer p-3 text-center font-medium">
              {g.title}
              <ScheduleStart fights={g.fights} />
            </summary>
            <div
              className={
                jury
                  ? "grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))]"
                  : "flex flex-col justify-center overflow-auto md:flex-row"
              }
            >
              {g.fights.map((f, i) => (
                <div className="border-border flex-1 border" key={f.id}>
                  <Room fight={f} base={base} index={i} />
                  {jury ? (
                    <div className="p-3 pt-1">
                      <JuryRoster jury={f.jury} compact />
                    </div>
                  ) : (
                    f.teams.map((team) => (
                      <div className="border-border border-t p-2 text-center wrap-anywhere" key={team.id}>
                        {teamName(team)}
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          </details>
        ))}
      {!groups.some((g) => g.fights.length) && <p className="p-5 text-center">Бои ещё не назначены</p>}
    </div>
  )
}
export function FightCard({
  fight: f,
  teamName,
  base,
  index,
  details = false,
}: {
  fight: Fight
  teamName: TeamName
  base: string
  index: number
  details?: boolean
}) {
  return (
    <div className="bg-bg-alt border-border max-w-full rounded-2xl border px-3 py-4 md:px-7">
      <Room fight={f} index={index} base={base} detailsLink={!details} />
      <div className="overflow-x-auto">
        {f.fightResults.length ? (
          <FightGrid teams={f.fightResults.map((result) => teamScore(result, teamName))} />
        ) : (
          <p className="text-center">{f.teams.map(teamName).join(" · ") || "Команды ещё не назначены"}</p>
        )}
      </div>
      {details && (
        <section className="border-border mt-4 border-t pt-5">
          <h2 className="mb-4 text-center text-2xl font-bold">Жюри</h2>
          <JuryRoster jury={f.jury} />
        </section>
      )}
      {details && !!f.actions.length && (
        <ActionPanels>
          {f.actions.map((a) => (
            <div key={a.id} className="py-5">
              <h3 className="text-center text-xl font-bold">
                {a.problem ? problemName(a.problem) : "Задача не выбрана"}
              </h3>
              {a.problemCalls.map((call, i) => (
                <p key={i} className="text-text-alt text-center">
                  {problemName(call.calledProblem)} · {callLabels[call.callResult]}
                </p>
              ))}
              <div className="mt-5 flex flex-wrap justify-center gap-4">
                {a.performances.map((p) => (
                  <div key={p.id} className="border-border flex-1 rounded-2xl border p-5 text-center">
                    <p className="text-text-alt uppercase">{roles[p.teamRole]}</p>
                    <h4 className="text-xl font-medium wrap-anywhere">{p.team && teamName(p.team)}</h4>
                    {p.alertMessage ? (
                      <p className="text-accent-warning font-bold wrap-anywhere">{p.alertMessage}</p>
                    ) : (
                      <p>{performers(p).map(fullName).join(", ")}</p>
                    )}
                    {f.jury.filter(canScore).map((j) => {
                      const score = p.scores.find((s) => s.jury.id === j.id)
                      if (!score) return null
                      return (
                        <div className="border-border mt-2 flex justify-between gap-5 border-t pt-2" key={j.id}>
                          <span>{jurorLabel(j)}</span>
                          <b>{score.score}</b>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </ActionPanels>
      )}
    </div>
  )
}

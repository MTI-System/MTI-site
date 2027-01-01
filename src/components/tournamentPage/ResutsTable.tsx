import { tournamentsApiServer } from "@/api/tournaments/serverApiInterface"
import { makeTournamentsStoreServer } from "@/api/tournaments/serverStore"
import twclsx from "@/utils/twClassMerge"
import style from "@/styles/gradient.module.css"
import Link from "next/link"
import React from "react"

export default async function ResultsTable({ tournamentId }: { tournamentId: number }) {
  const store = makeTournamentsStoreServer()
  const promise = store.dispatch(tournamentsApiServer.endpoints.getTournamentTable.initiate({ id: tournamentId }))
  const { data: table, error } = await promise
  console.log("tournament fetch", table, error)
  const { data: tournament, error: tournamentError } = await store.dispatch(
    tournamentsApiServer.endpoints.getTournamentCard.initiate({ id: tournamentId }),
  )
  const isYNT = tournament?.tournament_type === 2
  return (
    <ResultsGrid
      table={table ?? undefined}
      isYNT={isYNT}
      tournamentId={tournamentId}
      base={`/tournaments/${tournamentId}`}
    />
  )
}
export function ResultsGrid({
  table,
  isYNT = false,
  tournamentId,
  base,
  diplomas,
}: {
  table?: import("@/types/TournamentsAPI").TournamentResultsTableEntity
  isYNT?: boolean
  tournamentId?: number
  base: string
  diplomas?: ReadonlyMap<number, React.ReactNode>
}) {
  const trStyle = "font-medium bg-transparent"
  const maxScore = Math.max(...(table?.table_lines.map((l) => Math.max(...l.scores.map((s) => s.score))) ?? [0]))
  const minScore = Math.min(
    ...(table?.table_lines.map((l) => Math.min(...l.scores.map((s) => s.score).filter((val) => val !== 0))) ?? [0]),
  )

  // const maxFightsFilled = Math.max(...table?.table_lines.map(l=>l.scores.length)??[0])
  if (table?.table_lines.length === 0)
    return (
      <>
        <h2 className="text-text-main w-full pb-5 text-center text-2xl font-bold">Турнирная таблица</h2>
        <p className="text-text-main w-full text-center">Пока нет результатов</p>
      </>
    )

  const maxFilledFightsIndex =
    table?.table_lines.map((x, i) => [x.scores.length, i]).reduce((r, a) => (a[0] > r[0] ? a : r))[1] ?? 0
  const maxFightsFilled = table?.table_lines[maxFilledFightsIndex].scores.length ?? 0

  return (
    <>
      <h2 className="text-text-main w-full pt-2.75 pb-3 text-center text-2xl font-bold">Турнирная таблица</h2>
      <div className="border-border mx-0.5 flex shrink-0 items-start justify-start overflow-x-auto rounded-2xl border sm:mx-5">
        <table className="0 w-full overflow-hidden">
          <thead className={twclsx(trStyle, "border-b-border border-b")}>
            <tr key={0} className="">
              <th className="bg-card-alt text-text-main font-bold" rowSpan={isYNT ? 2 : undefined} scope="col">
                <p className="text-md flex h-full w-full flex-row px-8 py-4 font-medium sm:text-sm lg:text-lg">
                  КОМАНДА
                </p>
              </th>
              {isYNT && (
                <th className="bg-card-alt text-text-main font-medium" rowSpan={isYNT ? 2 : undefined} scope="col">
                  <p className="text-md h-full w-full px-2 py-4 text-center font-medium text-wrap sm:text-sm lg:text-lg">
                    SV
                  </p>
                </th>
              )}
              {isYNT && (
                <th className="bg-card-alt text-text-main font-medium" rowSpan={isYNT ? 2 : undefined} scope="col">
                  <p className="text-md h-full w-full px-2 py-4 text-center font-medium text-wrap sm:text-sm lg:text-lg">
                    TSP
                  </p>
                </th>
              )}
              {isYNT && (
                <th className="bg-card-alt text-text-main font-bold" rowSpan={isYNT ? 2 : undefined} scope="col">
                  <p className="text-md h-full w-full px-6 py-4 text-center font-medium sm:text-sm lg:text-lg">ИНТРО</p>
                </th>
              )}

              {table?.table_lines[maxFilledFightsIndex].scores.map((score, idx) => (
                <th
                  key={idx}
                  className="bg-card-alt text-text-main font-medium"
                  colSpan={isYNT ? 2 : undefined}
                  scope="col"
                >
                  <Link
                    className="text-text-main hover:bg-hover text-md flex h-full w-full cursor-pointer flex-row items-center justify-center px-2 py-4 font-medium sm:text-sm lg:text-lg"
                    href={`${base}/fights/${score.fight_container_id}`}
                  >
                    {score.fight_container_name.toUpperCase()}
                  </Link>
                </th>
              ))}
              {!isYNT && (
                <th className="bg-card-alt text-text-main font-medium" rowSpan={isYNT ? 2 : undefined} scope="col">
                  <p className="text-md flex h-full w-full flex-row px-3 py-4 text-center font-medium text-wrap sm:text-sm lg:text-lg">
                    ИТОГО
                  </p>
                </th>
              )}
            </tr>

            {isYNT && (
              <tr>
                {table?.table_lines[maxFilledFightsIndex].scores.map((score, idx) => (
                  <React.Fragment key={idx}>
                    <th key={idx + "PP"} className="bg-card-alt text-text-main text-center font-medium" scope="col">
                      V
                    </th>
                    <th key={idx} className="bg-card-alt text-text-main text-center font-medium" scope="col">
                      SP
                    </th>
                  </React.Fragment>
                ))}
              </tr>
            )}
          </thead>

          <tbody className="divide-border divide-y">
            {table?.table_lines.map((line, idx) => {
              const outsideScore = line.isOutsideScore ?? (tournamentId === 10 && [52, 53, 46].includes(line.team_id))
              return (
                <tr key={idx}>
                  <td className={trStyle}>
                    <Link
                      className="text-text-main hover:bg-hover text-md flex h-full w-full cursor-pointer flex-col px-8 py-2 font-medium sm:text-sm lg:text-lg"
                      href={`${base}/team/${line.team_id}`}
                    >
                      {line.team_name}
                      {diplomas?.get(line.team_id)}
                    </Link>
                  </td>
                  {isYNT && (
                    <td
                      className={twclsx(trStyle, "text-text-main text-md px-2 py-1 text-center md:text-lg", {
                        "text-text-hover!": outsideScore,
                      })}
                    >
                      {line.result_win_coefficient}
                    </td>
                  )}
                  {isYNT && (
                    <td className={twclsx(trStyle, "text-text-main text-md px-3 py-1 md:text-lg")}>
                      {line.resultScore}
                    </td>
                  )}
                  {isYNT && (
                    <td
                      className={twclsx(
                        trStyle,
                        "text-text-main text-md cursor-pointer rounded-full px-2 py-1 text-center sm:text-sm lg:text-lg",
                        {
                          "text-text-hover!": outsideScore,
                        },
                      )}
                    >
                      {line.opening_score}
                    </td>
                  )}
                  {line.scores.map((score, idx) => (
                    <React.Fragment key={idx}>
                      {isYNT && (
                        <td
                          className={twclsx(
                            trStyle,
                            "text-text-main text-md cursor-pointer rounded-full px-3 py-1 text-center sm:text-sm lg:text-lg",
                            {
                              "text-text-hover!": outsideScore,
                              [style.sampledText]: !isYNT,
                            },
                          )}
                          style={{
                            ["--t" as any]: score.win_coefficient,
                          }}
                        >
                          {score.win_coefficient}
                        </td>
                      )}
                      <td
                        className={twclsx(
                          trStyle,
                          "text-text-main text-md cursor-pointer rounded-full px-4 py-1 text-center sm:text-sm lg:text-lg",
                          {
                            "text-text-hover!": outsideScore,
                            [style.sampledText]: !isYNT,
                          },
                        )}
                        style={{
                          ["--t" as any]: (score.score - minScore) / (maxScore - minScore || 1),
                        }}
                      >
                        {score.score}
                      </td>
                    </React.Fragment>
                  ))}
                  {Array(maxFightsFilled - line.scores.length)
                    .fill(null)
                    .map((_, index) => (
                      <td
                        key={`${idx}  ${index}`}
                        className={twclsx(trStyle, "px-2 py-1 text-center", {
                          "text-text-hover!": outsideScore,
                          [style.sampledText]: !isYNT,
                        })}
                        style={{ ["--t" as any]: (0 - minScore) / (maxScore - minScore || 1) }}
                      >
                        0
                      </td>
                    ))}
                  {!isYNT && (
                    <td
                      className={twclsx(trStyle, "text-text-main text-md px-3 py-1 md:text-lg", {
                        "text-text-hover!": outsideScore,
                      })}
                    >
                      {line.resultScore}
                      {outsideScore && " (Вне зачёта)"}
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

import "server-only"
import { session } from "@/api/oidc/server"
import {
  firstAction,
  sortByRole,
  type Fight,
  type Kind,
  type Role,
  type Summary,
  type TeamRef,
  type Tournament,
} from "./model"
import { tournamentQuery } from "./operations"
export async function graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const user = await session()
  const response = await fetch(process.env.MTIYT_GRAPHQL_URL ?? "http://localhost:8080/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(user ? { Authorization: "Bearer " + user.token } : {}) },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    redirect: "error",
  })
  if (!response.ok) throw new Error("Сервер турниров недоступен")
  const { data, errors } = await response.json()
  if (errors?.length || !data) throw new GraphError(errors?.[0]?.message || "Сервер не вернул данные")
  return data
}
export class GraphError extends Error {}
export async function summaries(kind: Kind) {
  const data = await graphql<{ tournaments: { results: Summary[] } }>(tournamentQuery(kind, false))
  return data.tournaments.results
}
export async function tournament(kind: Kind, id: string) {
  const data = await graphql<{ tournaments: { results: Tournament[] } }>(tournamentQuery(kind, true))
  const t = data.tournaments.results.find((item) => item.id === id)
  if (t) {
    t.teams = t.teams.filter((team) => team.status === "ACTIVE")
    for (const group of t.fightGroups) for (const fight of group.fights) orderFightRows(fight)
  }
  return t
}

function orderFightRows(fight: Fight) {
  const byTeam = new Map<string, Role>()
  for (const { team, role } of fight.drawNumbers) {
    if (team) byTeam.set(team.id, role)
  }
  for (const { team, teamRole } of firstAction(fight)?.performances ?? []) {
    if (team) byTeam.set(team.id, teamRole)
  }
  const roleOf = (team: TeamRef) => byTeam.get(team.id)
  fight.teams = sortByRole(fight.teams, roleOf)
  fight.fightResults = sortByRole(fight.fightResults, (row) => roleOf(row.team))
  for (const action of fight.actions) {
    action.performances = sortByRole(action.performances, (p) => p.teamRole)
  }
  fight.jury.sort((a, b) => a.orderNumber - b.orderNumber)
}

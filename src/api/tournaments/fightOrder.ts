import { roleOrder, roles, sortByRole } from "@/api/ypt/model"
import type { FightActionInterface, FightInformationInterface } from "@/types/TournamentsAPI"

export function startingActionId(fight: FightInformationInterface) {
  return fight.teams?.length && fight.label !== "Открытие" ? fight.actions[0] : undefined
}

export function roleByTitle(title?: string) {
  return roleOrder.find((role) => roles[role] === title)
}

export function orderedTeams(fight: FightInformationInterface, action?: FightActionInterface | null) {
  const teams = fight.teams ?? []
  if (!action) return teams
  const byTeam = new Map(action.playerLines.map((line) => [line.team.id, roleByTitle(line.role?.title)]))
  return sortByRole(teams, (team) => byTeam.get(team.id))
}

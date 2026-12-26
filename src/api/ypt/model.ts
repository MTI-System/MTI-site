export const modules = { "siberian-ypt": "SiberianYpt", "bobr-trophy-ypt": "BobrTrophyYpt" } as const
export type Kind = keyof typeof modules
export const names = { "siberian-ypt": "Сибирский ТЮФ", "bobr-trophy-ypt": "Кубок Бобра" }
export const statuses = {
  DRAFT: "Черновик",
  PLANNED: "Запланирован",
  REGISTRATION: "Регистрация открыта",
  REGISTRATION_CLOSED: "Регистрация закрыта",
  ONGOING: "Проводится",
  ENDED: "Завершён",
}
export const roles = { REPORTER: "Докладчик", OPPONENT: "Оппонент", REVIEWER: "Рецензент", SPECTATOR: "Наблюдатель" }
export const userRoles = { TEAM_MEMBER: "Член команды", JURY_COMMISSION: "Член жюри" }
export const memberRoles = {
  PLAYER: "Игрок",
  RESERVE: "Запасной",
  COACH: "Тренер",
  SPECTATOR: "Наблюдатель",
}
export type Role = keyof typeof roles
// The draw and initFinalFight use this order for the first action.
export const roleOrder: readonly Role[] = ["REPORTER", "OPPONENT", "REVIEWER", "SPECTATOR"]

export function sortByRole<T>(rows: T[], roleOf: (row: T) => Role | undefined) {
  function rank(row: T) {
    const role = roleOf(row)
    const index = role ? roleOrder.indexOf(role) : -1
    return index === -1 ? roleOrder.length : index
  }
  return [...rows].sort((a, b) => rank(a) - rank(b))
}

export type Participant = {
  id: string
  firstName: string
  secondName: string
  thirdName: string
  roles: (keyof typeof userRoles)[]
}
export const juryRoles = { JURY: "Жюри", HOST: "Ведущий без оценок", JURY_HOST: "Судящий ведущий" }
export type Juror = Participant & { orderNumber: number; juryRole: keyof typeof juryRoles }
export const canScore = (j: Juror) => j.juryRole === "JURY" || j.juryRole === "JURY_HOST"
export type Problem = { problemID: string; problemNumber: number; title: string; text: string; year: number }
export type TeamRef = { id: string; title: string }
export type TeamLocation = { country: string; city: string; educationalInstitution: string | null }
export type Team = TeamRef & {
  locations: TeamLocation[]
  members: { role: keyof typeof memberRoles; user: Participant }[]
  status: "DELETED" | "ACTIVE"
  problems?: Problem[]
  isOutsideScore?: boolean
}
export const teamPlayers = (team: Team) =>
  team.members.flatMap(({ user, role }) => (role === "PLAYER" || role === "RESERVE" ? [user] : []))
export type Performance = {
  id: string
  alertMessage: string | null
  player: Participant | null
  team: TeamRef | null
  teamRole: Role
  scores: { jury: { id: string }; score: number }[]
}
export type Action = {
  id: string
  problem: Problem | null
  performances: Performance[]
  problemCalls: {
    calledProblem: Problem
    callResult: "ACCEPTED" | "DECLINED"
    reporterTeam: TeamRef
    opponentTeam: TeamRef
  }[]
}
export type Result = {
  team: TeamRef
  reportedProblem: Problem | null
  fightResultScore: number
  reporterScore: number
  opponentScore: number
  reviewerScore: number
  reporterCoefficient: number
}
export type Fight = {
  id: string
  startTime: string | null
  meetLink?: string | null
  boardLink?: string | null
  teams: TeamRef[]
  jury: Juror[]
  drawNumbers: { number: number; role: Role; team: TeamRef | null }[]
  actions: Action[]
  fightResults: Result[]
}
export function firstAction(fight: Fight) {
  return fight.actions.reduce<Action | undefined>(
    (first, action) => (!first || BigInt(action.id) < BigInt(first.id) ? action : first),
    undefined,
  )
}
export type Group = { id: string; title: string; fights: Fight[] }
export type Summary = {
  id: string
  globalID: string | null
  year: number
  title: string
  description: string
  beginDate: string | null
  endDate: string | null
  location: string | null
  bannerImageUrl: string | null
  logoImageUrl: string | null
  tournamentStatus: keyof typeof statuses
}
export type Tournament = Summary & {
  informationText: string | null
  teams: Team[]
  users: Participant[]
  problems: Problem[]
  fightGroups: Group[]
  qualificationStageResults: {
    team: TeamRef & { isOutsideScore?: boolean }
    resultScore: number
    fightContainerResults: { title: string; groupId: string; score: number }[]
  }[]
  finalStageResults: { team: TeamRef; finalFightResult: Result }[]
}
export type Permissions = {
  globalPermissions: string[]
  tournamentPermissions: { tournamentId: string | number; permissions: string[] }[]
}
export const canCreate = (p?: Permissions) => p?.globalPermissions.includes("TOURNAMENT_OWNER") ?? false
export const owns = (p: Permissions | undefined, id: string | null) =>
  !!id && !!p?.tournamentPermissions.some((t) => String(t.tournamentId) === id && t.permissions.includes("OWNER"))
export const basePath = (kind: Kind, id: string) => `/tournaments/${kind}/${id}`
export const fullName = (p: Participant) => [p.secondName, p.firstName, p.thirdName].filter(Boolean).join(" ")
export const jurorLabel = (j: Juror) => `${j.orderNumber}. ${fullName(j)} · ${juryRoles[j.juryRole]}`
export const problemName = (p: Problem) => `${p.problemNumber}. ${p.title}`
export function webLink(url?: string | null) {
  return url && /^https?:\/\//i.test(url) ? url : undefined
}

export function fightTime(value: string) {
  return value.slice(0, 10).split("-").reverse().join(".") + " " + value.slice(11, 16)
}

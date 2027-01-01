import { modules, type Kind } from "./model"
const cardFields =
  "id globalID title description year beginDate endDate bannerImageUrl logoImageUrl location tournamentStatus"
const problem = "problemID problemNumber title text year"
const result = `team{id title} reportedProblem{${problem}} fightResultScore reporterScore opponentScore reviewerScore reporterCoefficient`
export function tournamentQuery(kind: Kind, details: boolean) {
  const m = modules[kind]
  const bobr = kind === "bobr-trophy-ypt"
  const spt = kind === "russian-spt"
  const person = "id firstName secondName thirdName"
  const user = `${person} ... on ${m}UserInTournamentView{roles}`
  const fields = `informationText problems{${problem}} users{${user}}
 teams{id title status ${spt ? "tournamentResult" : ""} locations{country city educationalInstitution} members{role user{${user}}} ${bobr ? `problems{${problem}}` : "isOutsideScore"}}
 qualificationStageResults{team{id title ${bobr ? "" : "isOutsideScore"}} resultScore fightContainerResults{groupId title score}}
 finalStageResults{team{id title} finalFightResult{${result}}}
 fightGroups{id title fights{
 id startTime ${bobr ? "meetLink boardLink" : ""} teams{id title} jury{${person} roles orderNumber juryRole}
 drawNumbers{number role team{id title}} fightResults{${result}}
 actions{id problem{${problem}} problemCalls{calledProblem{${problem}} callResult reporterTeam{id title} opponentTeam{id title}}
 performances{id teamRole alertMessage team{id title} ${spt ? "players" : "player"}{${user}} scores{jury{id} score}}}
 }}`
  return `query { tournaments:get${m}Tournaments{results{... on ${m}TournamentView{${cardFields} ${details ? fields : ""}}}}}`
}
// Names and input types differ between tournament modules.
export function mutations(kind: Kind) {
  const m = modules[kind],
    b = kind === "bobr-trophy-ypt"
  const prefix = kind === "siberian-ypt" ? "" : m
  const spt = kind === "russian-spt"
  function operation(name: string, types: Record<string, string>, fields = "", scoped = true) {
    const args: Record<string, string> = scoped ? { tournamentID: "ID!", ...types } : types
    const keys = Object.keys(args)
    return `mutation(${keys.map((k) => "$" + k + ":" + args[k]).join(",")}){result:${name}(${keys.map((k) => k + ":$" + k).join(",")}) ${fields}}`
  }
  return {
    create: operation(
      `create${m}Tournament`,
      {
        tournamentTitle: "String!",
        year: "Int!",
        tournamentDescription: "String!",
        beginDate: "String",
        endDate: "String",
        location: "String",
        bannerImageUrl: "String",
        logoImageUrl: "String",
        informationText: "String",
      },
      "{id}",
      false,
    ),
    status: operation(`set${m}TournamentStatus`, { newStatus: prefix + "TournamentStatusView!" }, "{id}"),
    remove: operation(`delete${m}Tournament`, {}),
    addProblem: operation("createProblems", { inputs: "[CreateProblemInput!]!" }, "{problemID}", false),
    addTeams: operation(`add${m}TournamentTeams`, { teams: `[${m}TeamInTournamentInput!]!` }, "{id}"),
    teamResult: spt
      ? operation(
          "setRussianSptTeamTournamentResult",
          { teamInTournamentID: "ID!", tournamentResult: "RussianSptTournamentResult" },
          "{id tournamentResult}",
          false,
        )
      : null,
    updateTeam: operation(
      `update${m}TournamentTeam`,
      {
        teamInTournamentID: "ID!",
        title: "String",
        locations: "[TeamLocationInput!]",
        ...(b ? { problems: "[ID!]" } : { isOutsideScore: "Boolean" }),
      },
      "{id}",
      false,
    ),
    removeTeam: operation(`delete${m}TournamentTeams`, { teamInTournamentID: "ID!" }, "", false),
    addUsers: operation(`add${prefix}UsersInTournament`, { users: `[${prefix}UsersInTournamentInput!]!` }, "{id}"),
    removeUser: operation(`delete${prefix}UserInTournament`, { userID: "ID!" }),
    init: operation(`init${m}Fights`, {}, "{id}"),
    initFinal: operation(`init${m}FinalFight`, { teamInTournamentIDs: "[ID!]!" }),
    numbers: operation(`set${m}DrawNumbers`, { drawNumbers: `[${prefix || "SiberianYpy"}DrawNumberInput!]!` }),
    draw: operation(`set${m}DrawResults`, { drowResults: `[${m}DrawResultInput!]!` }),
    jury: operation(`set${m}FightJuries`, { fightID: "ID!", juries: `[${b ? "BobrTrophy" : m}FightJuryInput!]!` }),
    alertMessage: operation(`set${m}FightTeamAlertMessage`, {
      fightID: "ID!",
      teamInTournamentID: "ID!",
      alertMessage: "String",
    }),
    links: b
      ? operation("setBobrTrophyYptFightLinks", { fightID: "ID!", meetLink: "String", boardLink: "String" })
      : null,
    order: spt
      ? operation("setRussianSptFightOrder", { fightID: "ID!", teams: "[RussianSptFightTeamRoleInput!]!" })
      : null,
    player: spt
      ? operation("setRussianSptPerformancePlayers", { performanceID: "ID!", playerIDs: "[ID!]!" })
      : operation(b ? "setBobrTrophyYptPerformancePlayer" : "setPerformancePlayer", {
          performanceID: "ID!",
          playerID: "ID!",
        }),
    calls: operation(`set${m}ProblemCalls`, { actionID: "ID!", calls: `[${m}ProblemCallInput!]!` }),
    scores: operation(`set${m}Scores`, { performanceID: "ID!", scores: `[${m}ScoreInput!]!` }),
  }
}
export type Operation = keyof ReturnType<typeof mutations>

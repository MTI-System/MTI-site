import type { TeamLogsInterface, TournamentCardInterface, TournamentResultsTableEntity } from "@/types/TournamentsAPI"
import type { ProblemInterface } from "@/types/problemAPI"
import {
  basePath,
  statuses,
  webLink,
  type Kind,
  type Problem,
  type Result,
  type Summary,
  type Tournament,
} from "./model"

export type AboutBlock = { title: string; text: string } | { title: string; href: string; host: string }

// The old tournament page received one material per section or standalone link.
export function aboutBlocks(text: string): AboutBlock[] {
  const blocks: AboutBlock[] = []
  let title = ""
  let lines: string[] = []

  function flushText() {
    const body = lines.join("\n").trim()
    if (title || body) blocks.push({ title, text: body })
    title = ""
    lines = []
  }

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    const heading = /^##(?!#)(.+)$/.exec(trimmed)
    if (heading) {
      flushText()
      title = heading[1].trim()
      continue
    }
    const link = /^\[([^\]]+)\]\((https?:\/\/\S+)\)$/i.exec(trimmed)
    if (link && URL.canParse(link[2])) {
      flushText()
      const [, label, href] = link
      blocks.push({ title: label, href, host: new URL(href).host })
      continue
    }
    lines.push(line)
  }
  flushText()
  return blocks
}

function cardDescription(description: string) {
  const blocks = aboutBlocks(description)
  if (!blocks.some((block) => block.title)) return description
  for (const block of blocks) {
    if ("text" in block && block.text) return block.text.split(/\n[ \t]*\n/, 1)[0]
  }
  return blocks[0].title
}

export function card(kind: Kind, t: Summary | Tournament): TournamentCardInterface {
  const flag =
    t.tournamentStatus === "PLANNED" ? "FUTURED" : t.tournamentStatus === "ONGOING" ? "PROCESSING" : t.tournamentStatus
  return {
    id: Number(t.id),
    path: basePath(kind, t.id),
    title: t.title,
    description: cardDescription(t.description),
    year: t.year,
    tournament_type: 1,
    main_image: webLink(t.bannerImageUrl) ?? "",
    tournament_logo: webLink(t.logoImageUrl) ?? "",
    location: { id: 0, location_text: t.location || "Местоположение неизвестно" },
    start_date_timestamp: t.beginDate ? Date.parse(t.beginDate.slice(0, 10)) : 0,
    end_date_timestamp: t.endDate ? Date.parse(t.endDate.slice(0, 10)) : 0,
    badge: { badge_flag: flag, badge_title: statuses[t.tournamentStatus], badge_color: "" },
    materials: [],
    teams: "teams" in t ? t.teams.map((team) => ({ id: Number(team.id), name: team.title })) : [],
    fight_containers_cards: "fightGroups" in t ? t.fightGroups.map((g) => ({ id: Number(g.id), title: g.title })) : [],
  }
}
export function mergeCards(legacy: TournamentCardInterface[], incoming: TournamentCardInterface[], year: number) {
  return [...incoming.filter((t) => t.year === year), ...legacy.filter((t) => ![6, 10, 21, 24].includes(t.id))]
}
export function problemCard(p: Problem): ProblemInterface {
  return {
    id: Number(p.problemID),
    year: p.year,
    global_number: p.problemNumber,
    local_number: p.problemNumber,
    tournament_type: 1,
    problem_translations: [{ id: Number(p.problemID), problem_name: p.title, problem_text: p.text, problem_by: "" }],
    problem_sections: [],
    materials: [],
    sciences: [],
  }
}
export function logs(t: Tournament): TeamLogsInterface {
  return {
    teams: t.teams.map((team) => {
      const players = team.members.filter((p) => p.roles.includes("PLAYER") || p.roles.includes("REPLACEMENT"))
      const log: TeamLogsInterface["teams"][number] = {
        team: { id: Number(team.id), name: team.title, players: players.map((p) => ({ ...p, id: Number(p.id) })) },
        reported: [],
        opposed: [],
        rejected: [],
        players: players.map((p) => ({
          id: Number(p.id),
          first_name: p.firstName,
          second_name: p.secondName,
          third_name: p.thirdName,
          fights: [],
        })),
      }
      for (const group of t.fightGroups)
        for (const fight of group.fights)
          for (const action of fight.actions) {
            for (const call of action.problemCalls) {
              if (call.callResult === "DECLINED" && call.reporterTeam.id === team.id)
                log.rejected.push(problemCard(call.calledProblem))
            }
            for (const line of action.performances) {
              if (line.team?.id !== team.id || line.teamRole === "SPECTATOR") continue
              if (action.problem && line.teamRole === "REPORTER") log.reported.push(problemCard(action.problem))
              if (action.problem && line.teamRole === "OPPONENT") log.opposed.push(problemCard(action.problem))
              const player = log.players.find((p) => String(p.id) === line.player?.id)
              player?.fights.push({
                fight_id: Number(fight.id),
                fight_container_title: group.title,
                role: line.teamRole,
              })
            }
          }
      return log
    }),
  }
}
export function qualification(t: Tournament): TournamentResultsTableEntity {
  return {
    table_lines: t.qualificationStageResults.map((row) => ({
      team_id: Number(row.team.id),
      team_name: row.team.title,
      isOutsideScore: row.team.isOutsideScore,
      is_unknown_team: false,
      resultScore: row.resultScore,
      result_win_coefficient: 0,
      scores: row.fightContainerResults.map((s) => ({
        fight_container_id: Number(s.groupId),
        fight_container_name: s.title,
        score: s.score,
      })),
    })),
  }
}
export function teamScore(r: Result) {
  return {
    id: Number(r.team.id),
    name: r.team.title,
    score: r.fightResultScore,
    coefficient: r.reporterCoefficient,
    reporterScore: r.reporterScore,
    opponentScore: r.opponentScore,
    reviewerScore: r.reviewerScore,
    problemTitle: r.reportedProblem?.title,
    problemNumber: r.reportedProblem?.problemNumber,
  }
}

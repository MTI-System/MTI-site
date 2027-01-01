import type { TeamLogsInterface, TournamentCardInterface, TournamentResultsTableEntity } from "@/types/TournamentsAPI"
import type { ProblemInterface } from "@/types/problemAPI"
import {
  basePath,
  callLabels,
  roomName,
  statuses,
  tournamentType,
  performers,
  teamPlayers,
  webLink,
  type Kind,
  type Problem,
  type Result,
  type Summary,
  type TeamName,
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
    tournament_type: tournamentType(kind),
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
export function problemCard(kind: Kind, p: Problem): ProblemInterface {
  return {
    id: Number(p.problemID),
    year: p.year,
    global_number: p.problemNumber,
    local_number: p.problemNumber,
    tournament_type: tournamentType(kind),
    problem_translations: [{ id: Number(p.problemID), problem_name: p.title, problem_text: p.text, problem_by: "" }],
    problem_sections: [],
    materials: [],
    sciences: [],
  }
}
export function logs(kind: Kind, t: Tournament, teamName: TeamName): TeamLogsInterface {
  return {
    teams: t.teams.map((team) => {
      const players = teamPlayers(team)
      const log: TeamLogsInterface["teams"][number] = {
        team: { id: Number(team.id), name: teamName(team), players: players.map((p) => ({ ...p, id: Number(p.id) })) },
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
        for (const [roomIndex, fight] of group.fights.entries())
          for (const action of fight.actions) {
            for (const call of action.problemCalls) {
              if (call.callResult === "ACCEPTED" || call.reporterTeam.id !== team.id) continue
              const problem = problemCard(kind, call.calledProblem)
              if (call.callResult === "DECLINED") {
                log.rejected.push(problem)
                continue
              }
              const label = callLabels[call.callResult]
              log.rejected.push({
                ...problem,
                declineLabel:
                  call.callResult === "DECLINED_FIGHT" ? `${label} · ${group.title} · ${roomName(roomIndex)}` : label,
              })
            }
            for (const line of action.performances) {
              if (line.team?.id !== team.id || line.teamRole === "SPECTATOR") continue
              if (action.problem && line.teamRole === "REPORTER") log.reported.push(problemCard(kind, action.problem))
              if (action.problem && line.teamRole === "OPPONENT") log.opposed.push(problemCard(kind, action.problem))
              for (const participant of performers(line)) {
                const player = log.players.find((p) => String(p.id) === participant.id)
                player?.fights.push({
                  fight_id: Number(fight.id),
                  fight_container_title: group.title,
                  role: line.teamRole,
                })
              }
            }
          }
      return log
    }),
  }
}
export function qualification(t: Tournament, teamName: TeamName): TournamentResultsTableEntity {
  return {
    table_lines: t.qualificationStageResults.map((row) => ({
      team_id: Number(row.team.id),
      team_name: teamName(row.team),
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
export function teamScore(r: Result, teamName: TeamName) {
  return {
    id: Number(r.team.id),
    name: teamName(r.team),
    score: r.fightResultScore,
    coefficient: r.reporterCoefficient,
    reporterScore: r.reporterScore,
    opponentScore: r.opponentScore,
    reviewerScore: r.reviewerScore,
    problemTitle: r.reportedProblem?.title,
    problemNumber: r.reportedProblem?.problemNumber,
  }
}

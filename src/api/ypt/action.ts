"use server"
import { session } from "@/api/oidc/server"
import { canCreate, modules, owns, type Kind } from "./model"
import { mutations, type Operation } from "./operations"
import { GraphError, graphql, summaries, tournament } from "./server"

export async function save(kind: Kind, id: string, op: Operation, variables: Record<string, unknown>) {
  try {
    const user = await session()
    if (!user || !Object.hasOwn(modules, kind)) return { error: "Войдите в систему заново" }
    const operations = mutations(kind)
    if (!Object.hasOwn(operations, op) || !operations[op]) return { error: "Операция недоступна" }
    const teamOperation = op === "removeTeam" || op === "updateTeam"
    if (op === "create") {
      if (!canCreate(user.profile)) return { error: "Нет прав на создание турнира" }
    } else {
      const current = (await summaries(kind)).find((t) => t.id === id)
      if (!current || !owns(user.profile, current.globalID)) return { error: "Нет прав на управление турниром" }
      if (op === "addProblem") {
        const { problemNumber, title, text } = variables
        if (typeof title !== "string" || !title.trim() || typeof text !== "string" || !text.trim())
          return { error: "Введите название и условие задачи" }
        if (!Number.isInteger(problemNumber)) return { error: "Введите целый номер задачи" }
        const { result } = await graphql<{ result: { problemID: string }[] }>(operations.addProblem, {
          inputs: [
            {
              tournamentId: current.globalID,
              year: current.year,
              problemNumber,
              title: title.trim(),
              text: text.trim(),
              status: "ACTIVE",
            },
          ],
        })
        return result[0]?.problemID ? { id } : { error: "Не удалось добавить задачу" }
      }
      if (
        teamOperation &&
        !(await tournament(kind, id))?.teams.some((team) => team.id === variables.teamInTournamentID)
      )
        return { error: "Команда не найдена" }
    }
    const { result } = await graphql<{ result: boolean | { id: string } | unknown[] }>(operations[op], {
      ...variables,
      ...(op === "create" || teamOperation ? {} : { tournamentID: id }),
    })
    if (!result) return { error: "Не удалось сохранить изменения" }
    if (["updateTeam", "init", "initFinal", "numbers", "draw", "jury", "scores", "alertMessage"].includes(op)) {
      // The write already succeeded. Fall back to a page refresh if the follow-up read fails.
      const updated = await tournament(kind, id).catch(() => undefined)
      return { id, updated }
    }
    return { id: typeof result === "object" && "id" in result ? result.id : id }
  } catch (error) {
    return { error: error instanceof GraphError ? error.message : "Не удалось связаться с сервером турниров" }
  }
}

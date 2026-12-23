"use client"
import { useState } from "react"
import {
  fightTime,
  roles,
  fullName,
  jurorLabel,
  juryRoles,
  type Juror,
  problemName,
  type Action,
  type Fight,
  type Role,
  type TeamRef,
  type Tournament,
} from "@/api/ypt/model"
import { form, text, type EditorProps, type Submit } from "./forms"
import s from "./admin.module.css"

const scored = (f: Fight) => f.actions.some((a) => a.performances.some((p) => p.scores.length))
// initFinalFight assigns roles by position in the submitted list.
const roleOrder: Role[] = ["REPORTER", "OPPONENT", "REVIEWER", "SPECTATOR"]

function stages(t: Tournament) {
  // GraphQL omits group type. Each qualification row lists every qualifying group, even before scoring.
  const ids = new Set(t.qualificationStageResults[0]?.fightContainerResults.map((r) => r.groupId))
  const isQualifier = (group: Tournament["fightGroups"][number]) =>
    ids.size ? ids.has(group.id) : group.title !== "Финал"
  return {
    qualifiers: t.fightGroups.filter(isQualifier),
    finals: t.fightGroups.filter((g) => !isQualifier(g)),
  }
}

export function Draw({ kind, t, submit }: EditorProps) {
  const { qualifiers } = stages(t)
  const fights = qualifiers.flatMap((g) => g.fights)
  const allFights = t.fightGroups.flatMap((g) => g.fights)
  const cannotRecreate = allFights.some((f) => f.teams.length || f.drawNumbers.some((n) => n.team))
  const numbers = new Map(fights.flatMap((f) => f.drawNumbers.map((n) => [n.number, n.team] as const)))
  const assigned = fights.some((f) => f.teams.length || f.drawNumbers.some((n) => n.team))
  const locked =
    assigned && fights.some((f) => f.jury.length || scored(f) || f.actions.some((a) => a.problemCalls.length))
  const min = kind === "bobr-trophy-ypt" ? 2 : 3
  const slots = roleOrder.slice(0, min + 1)
  const [error, setError] = useState("")
  return (
    <div className={s.stack}>
      <section>
        <h2>1. Бои по группам</h2>
        <p>
          {t.teams.length < 4
            ? "Для создания боёв зарегистрируйте минимум четыре команды."
            : cannotRecreate
              ? "Команды уже распределены. Пересоздать бои нельзя."
              : `В каждой отборочной группе будут бои по ${min}–${min + 1} команды. Финалистов назначьте отдельно на вкладке «Финал».`}
        </p>
        <button
          type="button"
          className="bg-hover"
          disabled={cannotRecreate || t.teams.length < 4}
          onClick={() =>
            submit("init", {}, allFights.length ? "Заменить существующие бои во всех группах?" : undefined)
          }
        >
          {allFights.length ? "Пересоздать бои" : "Создать бои"}
        </button>
      </section>
      {!!fights.length && (
        <section>
          <h2>2. Стартовые роли в отборе</h2>
          <p>
            Заполните первый состав каждого отборочного боя. Один номер соответствует одной команде во всех группах.
          </p>
          <form
            key={JSON.stringify(fights.map((f) => [f.id, f.drawNumbers]))}
            onSubmit={form((d) => {
              const drawNumbers = []
              for (const f of fights) {
                const entries = slots.flatMap((role) => {
                  const number = text(d, f.id + role)
                  return number ? [{ fightID: f.id, drawNumber: Number(number), teamRole: role }] : []
                })
                if (slots.slice(0, min).some((r) => !text(d, f.id + r))) {
                  setError(`Бой № ${f.id} — заполните первые ${min} роли.`)
                  return
                }
                if (new Set(entries.map((e) => e.drawNumber)).size !== entries.length) {
                  setError(`Бой № ${f.id} — один номер указан дважды.`)
                  return
                }
                drawNumbers.push(...entries)
              }
              setError("")
              submit("numbers", { drawNumbers }, numbers.size ? "Заменить всю таблицу жеребьёвки?" : undefined)
            })}
          >
            {qualifiers.map((g) => (
              <div key={g.id} className={s.stack}>
                <h3>{g.title}</h3>
                {g.fights.map((f, i) => (
                  <div key={f.id} className="grid grid-cols-2 gap-3 md:flex md:items-end">
                    <strong className="md:min-w-32">
                      Бой {i + 1} · № {f.id}
                    </strong>
                    {slots.map((role, j) => (
                      <label className="flex-1" key={role}>
                        {roles[role]}
                        {j === min ? " (если есть)" : ""}
                        <input
                          disabled={assigned}
                          required={j < min}
                          name={f.id + role}
                          type="number"
                          min={1}
                          placeholder="№"
                          defaultValue={f.drawNumbers.find((n) => n.role === role)?.number}
                        />
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            ))}
            {error && (
              <p role="alert" className="text-negative">
                {error}
              </p>
            )}
            {!assigned && (
              <div className={s.row}>
                <button type="submit">Сохранить номера</button>
                {!!numbers.size && (
                  <button
                    type="button"
                    className={s.danger}
                    onClick={() => submit("numbers", { drawNumbers: [] }, "Очистить номера всех отборочных боёв?")}
                  >
                    Очистить таблицу
                  </button>
                )}
              </div>
            )}
          </form>
        </section>
      )}
      {!!numbers.size && (
        <section>
          <h2>3. Результаты жеребьёвки</h2>
          <p>
            {locked
              ? "Перераспределение заблокировано из-за назначенного жюри, вызовов или оценок."
              : "Назначьте каждому номеру отдельную команду. После сохранения в боях появятся действия и выступления."}
          </p>
          <form
            onSubmit={form((d) => {
              const drowResults = Array.from(numbers.keys(), (number) => ({ number, teamID: text(d, String(number)) }))
              if (new Set(drowResults.map((e) => e.teamID)).size !== numbers.size) {
                window.alert("Команда не может занимать два номера")
                return
              }
              submit(
                "draw",
                { drowResults },
                assigned
                  ? "Пересоздать действия и выступления? Назначенных игроков придётся выбрать заново."
                  : undefined,
              )
            })}
          >
            <div className={s.grid}>
              {Array.from(numbers)
                .sort(([a], [b]) => a - b)
                .map(([number, team]) => (
                  <label key={number}>
                    Номер {number}
                    <select name={String(number)} required disabled={locked} defaultValue={team?.id ?? ""}>
                      <option value="">Выберите команду</option>
                      {t.teams.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
            </div>
            {!locked && <button type="submit">Распределить команды</button>}
          </form>
        </section>
      )}
    </div>
  )
}
export function FinalFight({ kind, t, submit }: EditorProps) {
  const { finals } = stages(t)
  const [selected, setSelected] = useState<Partial<Record<Role, string>>>({})
  if (finals.length !== 1 || finals[0].fights.length > 1)
    return <section>В турнире должна быть одна финальная группа с одним боем.</section>
  const fight = finals[0].fights[0]
  if (!fight) return <section>Сначала создайте бои на вкладке «Жеребьёвка».</section>
  if (fight.teams.length) {
    const first = fight.actions.reduce<Action | undefined>(
      (first, action) => (!first || BigInt(action.id) < BigInt(first.id) ? action : first),
      undefined,
    )
    return (
      <section>
        <h2>Состав финала</h2>
        <p>Команды уже назначены. Выступления и оценки доступны на вкладке «Бои и оценки».</p>
        {fight.teams.map((team) => {
          const role = first?.performances.find((p) => p.team?.id === team.id)?.teamRole
          return (
            <div key={team.id} className={s.item}>
              {role && <strong>{roles[role]} · </strong>}
              {team.title}
            </div>
          )
        })}
      </section>
    )
  }
  const slots = roleOrder.slice(0, kind === "bobr-trophy-ypt" ? 3 : 4)
  return (
    <section>
      <h2>Состав финала</h2>
      <p>Выберите разные команды для первого действия. После сохранения изменить состав финала нельзя.</p>
      <form
        onSubmit={form((data) => {
          const teamInTournamentIDs = slots.map((role) => text(data, role)).filter(Boolean)
          if (new Set(teamInTournamentIDs).size !== teamInTournamentIDs.length) {
            window.alert("Выберите разные команды для каждой роли")
            return
          }
          submit("initFinal", { teamInTournamentIDs }, "Назначить финалистов? Изменить состав после сохранения нельзя.")
        })}
      >
        <div className={s.grid}>
          {slots.map((role) => (
            <label key={role}>
              {roles[role]}
              {role === "SPECTATOR" && " (необязательно)"}
              <select
                name={role}
                required={role !== "SPECTATOR"}
                value={selected[role] ?? ""}
                onChange={(e) => setSelected({ ...selected, [role]: e.target.value })}
              >
                <option value="">{role === "SPECTATOR" ? "Без наблюдателя" : "Выберите команду"}</option>
                {t.teams.map((team) => (
                  <option
                    key={team.id}
                    value={team.id}
                    disabled={slots.some((other) => other !== role && selected[other] === team.id)}
                  >
                    {team.title}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button type="submit">Назначить финалистов</button>
      </form>
    </section>
  )
}

function JuryEditor({ fight, users, submit }: { fight: Fight; users: Tournament["users"]; submit: Submit }) {
  const [members, setMembers] = useState<Pick<Juror, "id" | "juryRole">[]>(fight.jury)
  const eligible = users.filter((u) => u.roles.includes("JURY"))
  const available = eligible.filter((u) => !members.some((j) => j.id === u.id))
  function move(index: number, offset: number) {
    const next = [...members]
    const [member] = next.splice(index, 1)
    next.splice(index + offset, 0, member)
    setMembers(next)
  }
  return (
    <section>
      <h2>Жюри</h2>
      {scored(fight) ? (
        <>
          <p>После первой оценки состав, порядок и роли жюри менять нельзя.</p>
          {fight.jury.map((j) => (
            <div key={j.id}>{jurorLabel(j)}</div>
          ))}
        </>
      ) : !eligible.length ? (
        <p>Добавьте участников с ролью «Жюри».</p>
      ) : (
        <form
          onSubmit={form(() =>
            submit("jury", {
              fightID: fight.id,
              juries: members.map(({ id, juryRole }, index) => ({ juryID: id, orderNumber: index + 1, juryRole })),
            }),
          )}
        >
          {members.map((j, i) => {
            const member = eligible.find((u) => u.id === j.id)
            const name = member ? fullName(member) : j.id
            return (
              <div key={j.id} className={s.item}>
                <strong>
                  {i + 1}. {name}
                </strong>
                <div className={s.row}>
                  <select
                    className="flex-1"
                    aria-label={`Роль в бою · ${name}`}
                    value={j.juryRole}
                    onChange={(e) => {
                      const juryRole = e.target.value as Juror["juryRole"]
                      setMembers(members.map((item) => (item.id === j.id ? { ...item, juryRole } : item)))
                    }}
                  >
                    {Object.entries(juryRoles).map(([role, label]) => (
                      <option key={role} value={role}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button type="button" aria-label={`Выше · ${name}`} disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Ниже · ${name}`}
                    disabled={i === members.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={s.danger}
                    aria-label={`Убрать из жюри · ${name}`}
                    onClick={() => setMembers(members.filter((item) => item.id !== j.id))}
                  >
                    Убрать
                  </button>
                </div>
              </div>
            )
          })}
          {!!available.length && (
            <label>
              Добавить в жюри
              <select value="" onChange={(e) => setMembers([...members, { id: e.target.value, juryRole: "JURY" }])}>
                <option value="" disabled>
                  Выберите участника
                </option>
                {available.map((u) => (
                  <option key={u.id} value={u.id}>
                    {fullName(u)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="submit" disabled={!members.length && !fight.jury.length}>
            Сохранить состав
          </button>
        </form>
      )}
    </section>
  )
}

function TeamAlert({ fight, team, saved, submit }: { fight: Fight; team: TeamRef; saved: string; submit: Submit }) {
  const [value, setValue] = useState(saved)
  const message = value.trim()
  const length = Array.from(value).length
  const save = (alertMessage: string | null) =>
    submit("alertMessage", { fightID: fight.id, teamInTournamentID: team.id, alertMessage })
  return (
    <form className={s.item} onSubmit={form(() => save(message || null))}>
      <label>
        {team.title}
        <input
          name="alertMessage"
          placeholder="Неявка на бой"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={length > 100}
        />
      </label>
      <div className={s.between}>
        <div className={s.row}>
          <button type="submit" disabled={length > 100 || message === saved}>
            {saved && !message ? "Удалить сообщение" : "Сохранить сообщение"}
          </button>
          {saved && message && (
            <button type="button" className={s.danger} onClick={() => save(null)}>
              Удалить сообщение
            </button>
          )}
        </div>
        <small className={length > 100 ? "text-negative" : undefined}>{length} / 100</small>
      </div>
    </form>
  )
}

export function FightEditor(props: EditorProps) {
  const { t, kind, submit } = props
  const minScore = kind === "bobr-trophy-ypt" ? 0 : 1
  const [fightID, chooseFight] = useState("")
  const fights = t.fightGroups.flatMap((g) => g.fights)
  const f = fights.find((f) => f.id === fightID) ?? fights[0]
  if (!f) return <section>Сначала создайте бои на вкладке «Жеребьёвка».</section>
  const performances = f.actions.flatMap((action) => action.performances)
  return (
    <div className={s.stack}>
      <section>
        <label>
          Группа и бой
          <select value={f.id} onChange={(e) => chooseFight(e.target.value)}>
            {t.fightGroups.map((g) => (
              <optgroup label={g.title} key={g.id}>
                {g.fights.map((item, i) => (
                  <option key={item.id} value={item.id}>
                    {g.title} · Бой {i + 1} · {item.teams.map((x) => x.title).join(", ") || "Без команд"}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        {f.startTime && <p>Начало · {fightTime(f.startTime)}</p>}
      </section>
      <div key={f.id} className={s.stack}>
        <div className={s.columns}>
          <JuryEditor key={JSON.stringify(f.jury)} fight={f} users={t.users} submit={submit} />
          {kind === "bobr-trophy-ypt" && (
            <section>
              <h2>Ссылки на бой</h2>
              <form
                onSubmit={form((d) =>
                  submit("links", {
                    fightID: f.id,
                    meetLink: text(d, "meet") || null,
                    boardLink: text(d, "board") || null,
                  }),
                )}
              >
                <label>
                  Видеовстреча
                  <input type="url" name="meet" defaultValue={f.meetLink ?? ""} />
                </label>
                <label>
                  Доска
                  <input type="url" name="board" defaultValue={f.boardLink ?? ""} />
                </label>
                <button type="submit">Сохранить ссылки</button>
              </form>
            </section>
          )}
        </div>
        {!!f.teams.length && (
          <section>
            <h2>Сообщения команд</h2>
            <p>Сообщение заменит имя выступающего во всех действиях команды в этом бою.</p>
            <div className={s.columns}>
              {f.teams.map((team) => {
                const saved = performances.find((p) => p.team?.id === team.id)?.alertMessage ?? ""
                return <TeamAlert key={team.id + ":" + saved} fight={f} team={team} saved={saved} submit={submit} />
              })}
            </div>
          </section>
        )}
        {!f.actions.length && (
          <section>
            {stages(t).finals.some((group) => group.fights.includes(f))
              ? "Назначьте команды на вкладке «Финал», чтобы перейти к выступлениям."
              : "Распределите команды на вкладке «Жеребьёвка», чтобы перейти к выступлениям."}
          </section>
        )}
        {f.actions.map((a, i) => (
          <details key={a.id} open={i === 0}>
            <summary>
              Действие {i + 1} · {a.problem ? problemName(a.problem) : "Задача не выбрана"}
            </summary>
            <div className={s.stack}>
              <Calls {...props} action={a} />
              {a.performances.map((p) => {
                const players =
                  t.teams.find((x) => x.id === p.team?.id)?.members.filter((x) => x.roles.includes("PLAYER")) ?? []
                return (
                  <div key={p.id} className={s.item}>
                    <h2>
                      {roles[p.teamRole]} · {p.team?.title}
                    </h2>
                    {p.alertMessage && <p className="text-accent-warning font-bold wrap-anywhere">{p.alertMessage}</p>}
                    <div className={s.columns}>
                      <section>
                        <h3>Выступающий</h3>
                        {!players.length ? (
                          <p>В составе команды нет игроков.</p>
                        ) : (
                          <form
                            onSubmit={form((d) =>
                              submit("player", { performanceID: p.id, playerID: text(d, "player") }),
                            )}
                          >
                            <select aria-label="Выступающий" name="player" required defaultValue={p.player?.id ?? ""}>
                              <option value="">Выберите игрока</option>
                              {players.map((x) => (
                                <option key={x.id} value={x.id}>
                                  {fullName(x)}
                                </option>
                              ))}
                            </select>
                            <button type="submit">Назначить игрока</button>
                          </form>
                        )}
                      </section>
                      <section>
                        <h3>Оценки жюри</h3>
                        {!f.jury.length ? (
                          <p>Сначала назначьте жюри.</p>
                        ) : (
                          <form
                            onSubmit={form((d) =>
                              submit("scores", {
                                performanceID: p.id,
                                scores: f.jury.map((j) => ({ jury: j.id, score: Number(d.get(j.id)) })),
                              }),
                            )}
                          >
                            {f.jury.map((j) => (
                              <label key={j.id}>
                                {jurorLabel(j)}
                                <input
                                  name={j.id}
                                  type="number"
                                  required
                                  min={minScore}
                                  max={10}
                                  placeholder={`${minScore}–10`}
                                  defaultValue={p.scores.find((score) => score.jury.id === j.id)?.score}
                                />
                              </label>
                            ))}
                            <button type="submit">Сохранить оценки</button>
                          </form>
                        )}
                      </section>
                    </div>
                  </div>
                )
              })}
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}
function Calls({ action: a, kind, t, submit }: EditorProps & { action: Action }) {
  const team = t.teams.find((x) => x.id === a.performances.find((p) => p.teamRole === "REPORTER")?.team?.id)
  const problems = kind === "bobr-trophy-ypt" ? (team?.problems ?? []) : t.problems
  const [rejected, setRejected] = useState(
    a.problemCalls.filter((c) => c.callResult === "DECLINED").map((c) => c.calledProblem.problemID),
  )
  if (!problems.length)
    return (
      <p>{kind === "bobr-trophy-ypt" ? "У команды докладчика нет выбранных задач." : "В турнире пока нет задач."}</p>
    )
  const options = (
    <>
      <option value="">Выберите задачу</option>
      {problems.map((p) => (
        <option key={p.problemID} value={p.problemID}>
          {problemName(p)}
        </option>
      ))}
    </>
  )
  return (
    <form
      onSubmit={form((d) =>
        submit(
          "calls",
          {
            actionID: a.id,
            calls: [
              ...rejected.map((problemID) => ({ problemID, callStatus: "DECLINE" })),
              { problemID: text(d, "accepted"), callStatus: "ACCEPT" },
            ],
          },
          a.problemCalls.length ? "Заменить историю вызовов этого действия?" : undefined,
        ),
      )}
    >
      <h3>Вызовы · {team?.title}</h3>
      {rejected.map((id, i) => (
        <div key={i} className={s.row}>
          <label className="flex-1">
            Отказ {i + 1}
            <select
              required
              value={id}
              onChange={(e) => setRejected(rejected.map((v, j) => (j === i ? e.target.value : v)))}
            >
              {options}
            </select>
          </label>
          <button type="button" className={s.danger} onClick={() => setRejected(rejected.filter((_, j) => i !== j))}>
            Убрать
          </button>
        </div>
      ))}
      <button type="button" className="bg-hover" onClick={() => setRejected([...rejected, ""])}>
        + Добавить отказ
      </button>
      <label>
        Принятая задача
        <select required name="accepted" defaultValue={a.problem?.problemID ?? ""}>
          {options}
        </select>
      </label>
      <button type="submit">Сохранить вызовы</button>
    </form>
  )
}

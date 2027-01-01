"use client"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { save } from "@/api/ypt/action"
import { form, text, type Submit, type EditorProps } from "./forms"
import {
  names,
  degreeLabels,
  tournamentType,
  performers,
  basePath,
  statuses,
  userRoles,
  memberRoles,
  fullName,
  problemName,
  type Kind,
  type Team,
  type TeamLocation,
  type Problem,
  type Tournament,
} from "@/api/ypt/model"
import { Draw, FightEditor, FinalFight } from "./FightEditor"
import s from "./admin.module.css"

type Notice = { message: string; error?: boolean }

function useSave(kind: Kind, source?: Tournament) {
  const [snapshot, setSnapshot] = useState<{ source: Tournament; updated: Tournament }>()
  const router = useRouter()
  const [write, setWrite] = useState<Notice>()
  const [read, setRead] = useState<Notice>()
  const pending = !!write && !write.error
  const notice = write ?? read
  const refresh = useRef<AbortController | null>(null)
  useEffect(() => () => refresh.current?.abort(), [kind, source])

  async function refreshTournament(current: Tournament) {
    refresh.current?.abort()
    const controller = new AbortController()
    refresh.current = controller
    setRead({ message: "Сохранено. Обновляем данные…" })
    try {
      const response = await fetch(`/api/ypt/${kind}/${current.id}`, {
        signal: controller.signal,
        cache: "no-store",
        redirect: "error",
      })
      if (!response.ok) throw new Error()
      const updated: Tournament = await response.json()
      if (controller.signal.aborted) return
      setSnapshot({ source: current, updated })
      setRead((previous) => previous && { message: "Сохранено" })
    } catch {
      if (!controller.signal.aborted) {
        setRead({ error: true, message: "Сохранено, но данные не обновились. Обновите страницу." })
      }
    }
  }

  const submit: Submit = async (op, variables, confirmText, reset) => {
    if (pending || (confirmText && !window.confirm(confirmText))) return
    setWrite({ message: "Сохраняем…" })
    let result
    try {
      result = await save(kind, source?.id ?? "", op, variables)
    } catch {
      setWrite({ error: true, message: "Не удалось сохранить изменения. Проверьте соединение." })
      return
    }
    if (result.error || !result.id) {
      setWrite({ error: true, message: result.error || "Изменения не сохранены" })
      return
    }
    if (op === "create" || op === "remove") {
      setWrite({ message: "Сохранено" })
      router.replace(op === "create" ? basePath(kind, result.id) + "/admin" : `/tournaments?tt=${tournamentType(kind)}`)
      return
    }
    reset?.reset()
    setWrite(undefined)
    if (source) void refreshTournament(source)
  }
  const feedback = notice && (
    <div className={s.message} role={notice.error ? "alert" : "status"}>
      <div className={s.between}>
        {notice.message}
        {!pending && (
          <button
            type="button"
            aria-label="Закрыть"
            onClick={() => {
              setWrite(undefined)
              setRead(undefined)
            }}
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
  return { submit, pending, feedback, updated: snapshot && snapshot.source === source ? snapshot.updated : undefined }
}
export function Create({ defaultYear, initialKind }: { defaultYear: number; initialKind: Kind }) {
  const [kind, setKind] = useState<Kind>(initialKind)
  const { submit, pending, feedback } = useSave(kind)
  return (
    <div className={s.root} style={{ maxWidth: "52rem" }}>
      <Link href={`/tournaments?tt=${tournamentType(kind)}`}>← Все турниры</Link>
      <h1>Новый турнир</h1>
      {feedback}
      <section>
        <form
          onSubmit={form((data) => {
            const fields = Object.fromEntries(Array.from(data.keys(), (k) => [k, text(data, k) || null]))
            submit("create", {
              ...fields,
              year: Number(text(data, "year")),
              tournamentDescription: text(data, "tournamentDescription"),
            })
          })}
        >
          <fieldset disabled={pending}>
            <div className={s.grid}>
              <label>
                Турнир
                <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                  {Object.entries(names).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Год турнира
                <input type="number" name="year" required step={1} defaultValue={defaultYear} />
              </label>
            </div>
            <label>
              Название
              <input name="tournamentTitle" maxLength={255} required pattern=".*\S.*" />
            </label>
            <label>
              Описание
              <textarea name="tournamentDescription" maxLength={8192} rows={3} />
            </label>
            <div className={s.grid}>
              <label>
                Начало
                <input type="datetime-local" name="beginDate" />
              </label>
              <label>
                Окончание
                <input type="datetime-local" name="endDate" />
              </label>
            </div>
            <label>
              Место проведения
              <input name="location" />
            </label>
            <div className={s.grid}>
              {[
                ["bannerImageUrl", "Баннер"],
                ["logoImageUrl", "Логотип"],
              ].map(([key, title]) => (
                <label key={key}>
                  {title}
                  <input type="url" name={key} maxLength={255} placeholder="https://…" />
                </label>
              ))}
            </div>
            <label>
              Дополнительная информация
              <textarea rows={5} name="informationText" />
            </label>
            <p>
              Турнир появится в черновиках. Вы сможете добавить команды, провести жеребьёвку и открыть турнир для
              зрителей.
            </p>
            <button type="submit">Создать черновик</button>
          </fieldset>
        </form>
      </section>
    </div>
  )
}
export function Admin({ kind, tournament }: { kind: Kind; tournament: Tournament }) {
  const { submit, feedback, pending, updated } = useSave(kind, tournament)
  const t = updated ?? tournament
  const [tab, setTab] = useState(0)
  const props = { kind, t, submit }
  const fights = t.fightGroups.flatMap((g) => g.fights)
  return (
    <div className={s.root}>
      <div className={s.between}>
        <Link href={basePath(kind, t.id) + "/info/about"}>← Страница турнира</Link>
        <span>
          {names[kind]} · {t.year}
        </span>
      </div>
      <h1>{t.title}</h1>
      <div className={s.row}>
        <strong>{statuses[t.tournamentStatus]}</strong> · Команды {t.teams.length} · Участники {t.users.length} · Бои{" "}
        {fights.length}
      </div>
      <nav>
        {["Турнир", "Задачи", "Команды", "Участники", "Жеребьёвка", "Финал", "Бои и оценки"].map((item, i) => (
          <button type="button" key={i} aria-pressed={i === tab} onClick={() => setTab(i)}>
            {item}
          </button>
        ))}
      </nav>
      {tab !== 4 && feedback}
      <fieldset disabled={pending}>
        {tab === 0 && (
          <div className={s.columns}>
            <section>
              <h2>Статус турнира</h2>
              <form onSubmit={form((d) => submit("status", { newStatus: text(d, "status") }))}>
                <label>
                  Статус
                  <select name="status" defaultValue={t.tournamentStatus}>
                    {Object.entries(statuses).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <p>Черновик доступен только владельцам. При смене статуса турнир станет виден в общем списке.</p>
                <button type="submit">Сохранить статус</button>
              </form>
            </section>
            <section>
              <h2>Этапы турнира</h2>
              {t.fightGroups.map((g) => (
                <div className={s.between} key={g.id}>
                  <span>{g.title}</span>
                  <small>Боев · {g.fights.length}</small>
                </div>
              ))}
              <button type="button" className="text-accent-primary" onClick={() => setTab(4)}>
                Перейти к жеребьёвке →
              </button>
            </section>
            <details>
              <summary>Удаление турнира</summary>
              <p>Будут удалены турнир и его задачи, права на турнир отключатся.</p>
              <button
                type="button"
                className={s.danger}
                onClick={() => submit("remove", {}, `Удалить «${t.title}» вместе с задачами и правами доступа?`)}
              >
                Удалить турнир
              </button>
            </details>
          </div>
        )}
        {tab === 1 && <Problems {...props} />}
        {tab === 2 && <Teams {...props} />}
        {tab === 3 && <People {...props} />}
        {tab === 4 && <Draw {...props} feedback={feedback} />}
        {tab === 5 && <FinalFight {...props} />}
        {tab === 6 && <FightEditor {...props} />}
      </fieldset>
    </div>
  )
}
function Problems({ t, submit }: EditorProps) {
  const problems = [...t.problems].sort((a, b) => a.problemNumber - b.problemNumber)
  const nextNumber = (problems.at(-1)?.problemNumber ?? 0) + 1
  return (
    <div className={s.columns}>
      <section>
        <h2>Новая задача</h2>
        <form
          onSubmit={form((data, el) =>
            submit(
              "addProblem",
              {
                problemNumber: Number(text(data, "problemNumber")),
                title: text(data, "title"),
                text: text(data, "text"),
              },
              undefined,
              el,
            ),
          )}
        >
          <label>
            Номер задачи
            <input key={nextNumber} name="problemNumber" type="number" step={1} required defaultValue={nextNumber} />
          </label>
          <label>
            Название
            <input name="title" required maxLength={255} />
          </label>
          <label>
            Условие
            <textarea name="text" required maxLength={8192} rows={8} />
          </label>
          <p>Задача появится на странице турнира сразу после добавления. Год задачи — {t.year}.</p>
          <button type="submit">Добавить задачу</button>
        </form>
      </section>
      <section>
        <h2>Задачи турнира · {problems.length}</h2>
        {!problems.length && <p>Пока нет задач</p>}
        {problems.map((problem) => (
          <details key={problem.problemID} className="wrap-anywhere">
            <summary>{problemName(problem)}</summary>
            <p className="whitespace-pre-wrap">{problem.text}</p>
          </details>
        ))}
      </section>
    </div>
  )
}
function TeamProblems({ problems, selected = [] }: { problems: Problem[]; selected?: Problem[] }) {
  const options = new Map([...problems, ...selected].map((p) => [p.problemID, p]))
  const checked = new Set(selected.map((p) => p.problemID))
  return (
    <>
      <h3>Задачи команды</h3>
      <p>Команда сможет принимать вызовы только по выбранным задачам.</p>
      {!options.size && <p>В турнире пока нет задач.</p>}
      {Array.from(options.values())
        .sort((a, b) => a.problemNumber - b.problemNumber)
        .map((p) => (
          <label key={p.problemID}>
            <input name="problem" type="checkbox" value={p.problemID} defaultChecked={checked.has(p.problemID)} />
            {problemName(p)}
          </label>
        ))}
    </>
  )
}

function LocationFields({ locations }: { locations: TeamLocation[] }) {
  const [rows, setRows] = useState(() => locations.map((_, i) => i))
  const nextId = useRef(locations.length)
  return (
    <div className={s.stack}>
      <strong>Локации команды</strong>
      {rows.map((id, index) => (
        <fieldset key={id} className={s.item}>
          <div className={s.between}>
            <span>Локация {index + 1}</span>
            {(rows.length > 1 || !locations.length) && (
              <button type="button" className={s.danger} onClick={() => setRows(rows.filter((row) => row !== id))}>
                Удалить локацию
              </button>
            )}
          </div>
          <div className={s.grid}>
            <label>
              Страна
              <input name="country" required pattern=".*\S.*" defaultValue={locations[id]?.country} />
            </label>
            <label>
              Город
              <input name="city" required pattern=".*\S.*" defaultValue={locations[id]?.city} />
            </label>
          </div>
          <label>
            Учебное заведение (необязательно)
            <input name="educationalInstitution" defaultValue={locations[id]?.educationalInstitution ?? ""} />
          </label>
        </fieldset>
      ))}
      <button type="button" onClick={() => setRows([...rows, nextId.current++])}>
        Добавить локацию
      </button>
    </div>
  )
}

function changedLocations(data: FormData, saved: TeamLocation[]) {
  const cities = data.getAll("city")
  const institutions = data.getAll("educationalInstitution")
  const locations = data.getAll("country").map((country, i) => ({
    country: String(country).trim(),
    city: String(cities[i]).trim(),
    educationalInstitution: String(institutions[i]).trim() || null,
  }))
  // The API replaces locations only when given a non-empty list.
  if (!locations.length) return
  const unchanged =
    locations.length === saved.length &&
    locations.every(
      (location, i) =>
        location.country === saved[i].country.trim() &&
        location.city === saved[i].city.trim() &&
        location.educationalInstitution === (saved[i].educationalInstitution?.trim() || null),
    )
  if (!unchanged) return locations
}

function TeamEditor({ kind, t, team, submit }: EditorProps & { team: Team }) {
  const selected = team.problems?.map((p) => p.problemID) ?? []
  return (
    <details className="mt-3" key={JSON.stringify([team.title, team.isOutsideScore, selected, team.locations])}>
      <summary>Редактировать команду</summary>
      <form
        onSubmit={form((data, el) => {
          const changes: {
            title?: string
            problems?: string[]
            isOutsideScore?: boolean
            locations?: TeamLocation[]
          } = {}
          const title = text(data, "title")
          if (title !== team.title) changes.title = title
          const locations = changedLocations(data, team.locations)
          if (locations) changes.locations = locations
          if (kind === "bobr-trophy-ypt") {
            const problems = data.getAll("problem").map(String)
            if (problems.length !== selected.length || problems.some((id) => !selected.includes(id)))
              changes.problems = problems
          } else {
            const isOutsideScore = data.has("isOutsideScore")
            if (isOutsideScore !== team.isOutsideScore) changes.isOutsideScore = isOutsideScore
          }
          if (Object.keys(changes).length) submit("updateTeam", { teamInTournamentID: team.id, ...changes })
          else el.closest("details")?.removeAttribute("open")
        })}
      >
        <label>
          Название команды
          <input name="title" defaultValue={team.title} required pattern=".*\S.*" maxLength={100} />
        </label>
        {kind === "bobr-trophy-ypt" ? (
          <TeamProblems problems={t.problems} selected={team.problems} />
        ) : (
          <label>
            <input name="isOutsideScore" type="checkbox" defaultChecked={team.isOutsideScore} />
            Вне зачёта
          </label>
        )}
        <LocationFields locations={team.locations} />
        <button type="submit">Сохранить команду</button>
      </form>
    </details>
  )
}

function DiplomaEditor({ team, submit }: { team: Team; submit: Submit }) {
  const saved = team.tournamentResult ?? ""
  const [degree, setDegree] = useState<string>(saved)
  return (
    <details className="mt-3">
      <summary>Диплом · {saved ? degreeLabels[saved] : "Без степени"}</summary>
      <form
        onSubmit={form(() => submit("teamResult", { teamInTournamentID: team.id, tournamentResult: degree || null }))}
      >
        <label>
          Степень диплома
          <select value={degree} onChange={(event) => setDegree(event.target.value)}>
            <option value="">Без степени</option>
            {Object.entries(degreeLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={degree === saved}>
          Сохранить степень
        </button>
      </form>
    </details>
  )
}

function Teams({ kind, t, submit }: EditorProps) {
  const assigned = new Set(t.fightGroups.flatMap((g) => g.fights.flatMap((f) => f.teams.map((x) => x.id))))
  return (
    <div className={s.columns}>
      <section>
        <h2>Регистрация команды</h2>
        <form
          onSubmit={form((d, el) => {
            const globalTeamID = text(d, "globalTeamID") || null,
              teamNameInTournament = text(d, "teamNameInTournament") || null
            if (!globalTeamID && !teamNameInTournament) {
              window.alert("Укажите название или ID команды")
              return
            }
            submit(
              "addTeams",
              {
                teams: [
                  {
                    globalTeamID,
                    teamNameInTournament,
                    ...(kind === "bobr-trophy-ypt" ? { problems: d.getAll("problem") } : {}),
                  },
                ],
              },
              undefined,
              el,
            )
          })}
        >
          <label>
            Название команды
            <input name="teamNameInTournament" />
          </label>
          <label>
            ID глобальной команды
            <input
              name="globalTeamID"
              inputMode="numeric"
              pattern="[1-9][0-9]*"
              placeholder="Если команда уже существует"
            />
          </label>
          <p>Укажите хотя бы одно поле. Без названия будет использовано имя глобальной команды.</p>
          {kind === "bobr-trophy-ypt" && <TeamProblems problems={t.problems} />}
          <button type="submit">Добавить команду</button>
        </form>
      </section>
      <section>
        <h2>Команды · {t.teams.length}</h2>
        {t.teams.map((team) => (
          <div className={s.item} key={team.id}>
            <div className={s.between}>
              <strong>{team.title}</strong>
              {assigned.has(team.id) ? (
                <small>Назначена на бой</small>
              ) : (
                <button
                  className={s.danger}
                  type="button"
                  onClick={() =>
                    submit("removeTeam", { teamInTournamentID: team.id }, `Снять команду «${team.title}» с турнира?`)
                  }
                >
                  Снять
                </button>
              )}
            </div>
            <p>
              {team.members.map(({ user, role }) => `${fullName(user)} (${memberRoles[role]})`).join(", ") ||
                "Без участников"}
            </p>
            {team.isOutsideScore && <p>Вне зачёта</p>}
            {team.problems && <p>Задачи · {team.problems.map((p) => p.problemNumber).join(", ") || "не выбраны"}</p>}
            <TeamEditor kind={kind} t={t} team={team} submit={submit} />
            {kind === "russian-spt" && <DiplomaEditor key={team.tournamentResult} team={team} submit={submit} />}
          </div>
        ))}
      </section>
    </div>
  )
}
function TeamPicker({ teams }: { teams: Team[] }) {
  const [selected, setSelected] = useState<string[]>([])
  const available = teams.filter((team) => !selected.includes(team.id))

  return (
    <fieldset>
      <legend>Роли в командах</legend>
      {!teams.length && <p>Пока нет команд</p>}
      {selected.map((id) => {
        const team = teams.find((item) => item.id === id)
        if (!team) return null
        return (
          <div className={s.item} key={id}>
            <strong className="wrap-anywhere">{team.title}</strong>
            <div className={s.row}>
              <select
                className="flex-1"
                name={`team-${id}`}
                aria-label={`Роль в команде · ${team.title}`}
                defaultValue="PLAYER"
              >
                {Object.entries(memberRoles).map(([role, label]) => (
                  <option key={role} value={role}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className={s.danger}
                aria-label={`Убрать команду · ${team.title}`}
                onClick={() => setSelected(selected.filter((item) => item !== id))}
              >
                Убрать
              </button>
            </div>
          </div>
        )
      })}
      {!!available.length && (
        <label>
          Добавить команду
          <select value="" onChange={(e) => setSelected([...selected, e.target.value])}>
            <option value="" disabled>
              Выберите команду
            </option>
            {available.map((team) => (
              <option key={team.id} value={team.id}>
                {team.title}
              </option>
            ))}
          </select>
        </label>
      )}
    </fieldset>
  )
}

function People({ t, submit }: EditorProps) {
  const [filter, setFilter] = useState("")
  const [teamMember, setTeamMember] = useState(false)
  const assigned = new Set(
    t.fightGroups.flatMap((g) =>
      g.fights.flatMap((f) => [
        ...f.jury.map((j) => j.id),
        ...f.actions.flatMap((a) => a.performances.flatMap(performers).map((player) => player.id)),
      ]),
    ),
  )
  const memberships = new Map<string, string[]>()
  for (const team of t.teams) {
    for (const { user, role } of team.members) {
      const entries = memberships.get(user.id) ?? []
      entries.push(`${team.title} · ${memberRoles[role]}`)
      memberships.set(user.id, entries)
    }
  }
  return (
    <div className={s.columns}>
      <section>
        <h2>Новый участник</h2>
        <form
          onReset={() => setTeamMember(false)}
          onSubmit={form((d, el) =>
            submit(
              "addUsers",
              {
                users: [
                  {
                    secondName: text(d, "secondName"),
                    firstName: text(d, "firstName"),
                    patronymic: text(d, "patronymic"),
                    roles: d.getAll("roles"),
                    teams: t.teams.flatMap(({ id }) => {
                      const role = text(d, `team-${id}`)
                      return role ? [{ teamId: id, role }] : []
                    }),
                  },
                ],
              },
              undefined,
              el,
            ),
          )}
        >
          <label>
            Фамилия
            <input name="secondName" required />
          </label>
          <label>
            Имя
            <input name="firstName" required />
          </label>
          <label>
            Отчество
            <input name="patronymic" />
          </label>
          <h3>Роли в турнире</h3>
          <div className={s.row}>
            <label>
              <input
                name="roles"
                type="checkbox"
                value="TEAM_MEMBER"
                checked={teamMember}
                onChange={(e) => setTeamMember(e.target.checked)}
              />
              {userRoles.TEAM_MEMBER}
            </label>
            <label>
              <input name="roles" type="checkbox" value="JURY_COMMISSION" />
              {userRoles.JURY_COMMISSION}
            </label>
          </div>
          {teamMember && <TeamPicker teams={t.teams} />}
          <button type="submit">Добавить участника</button>
        </form>
      </section>
      <section>
        <h2>Участники · {t.users.length}</h2>
        <input
          type="search"
          aria-label="Поиск участников"
          placeholder="Найти по имени или команде"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        {t.users
          .filter((u) =>
            [fullName(u), ...(memberships.get(u.id) ?? [])].join(" ").toLowerCase().includes(filter.toLowerCase()),
          )
          .map((u) => (
            <div className={s.item} key={u.id}>
              <div className={s.between}>
                <strong>{fullName(u)}</strong>
                {!assigned.has(u.id) && (
                  <button
                    type="button"
                    className={s.danger}
                    onClick={() =>
                      submit("removeUser", { userID: u.id }, `Удалить регистрацию участника ${fullName(u)}?`)
                    }
                  >
                    Удалить
                  </button>
                )}
              </div>
              <p>{u.roles.map((r) => userRoles[r]).join(", ") || "Без ролей"}</p>
              <p>{memberships.get(u.id)?.join(", ") ?? "Без команды"}</p>
            </div>
          ))}
      </section>
    </div>
  )
}

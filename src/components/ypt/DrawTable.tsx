import { useEffect, useRef, useState, type ReactNode } from "react"
import { LuPlus } from "react-icons/lu"
import headerStyle from "@/styles/components/sections/app/header.module.css"
import { roles, teamTableTitles, webLink, type Group, type Kind, type Role, type Tournament } from "@/api/ypt/model"
import { form, type Submit } from "./forms"
import s from "./admin.module.css"

type Props = {
  kind: Kind
  groups: Group[]
  tournament: Pick<Tournament, "title" | "teams" | "logoImageUrl">
  slots: Role[]
  assigned: boolean
  locked: boolean
  submit: Submit
}

type Grid = Record<string, string>
const room = (index: number) => String.fromCharCode(65 + index)

// Legacy files store roles by row and rooms by column. Zero denotes an unused slot.
function readGrid(raw: unknown, groups: Group[], slots: Role[]): Grid {
  if (!Array.isArray(raw) || raw.length !== groups.length) {
    throw new Error(`Ожидается групп отборочных боёв — ${groups.length}.`)
  }
  const grid: Grid = {}
  const positional = raw.every((item) => item?.fight == null)
  const offset = raw.some((item) => item?.fight === 0) ? 0 : 1
  groups.forEach((group, i) => {
    const round = positional ? raw[i] : raw.find((item) => item?.fight === i + offset)
    const rows = round?.data
    if (!Array.isArray(rows) || rows.length < slots.length - 1 || rows.length > slots.length) {
      throw new Error(`${group.title} — ожидается от ${slots.length - 1} до ${slots.length} строк с ролями.`)
    }
    rows.forEach((row, j) => {
      if (!Array.isArray(row) || row.length !== group.fights.length) {
        throw new Error(`${group.title} — число столбцов должно совпадать с числом комнат (${group.fights.length}).`)
      }
      row.forEach((n, k) => {
        if (!Number.isInteger(n) || n < 0) throw new Error(`${group.title}, комната ${room(k)} — неверный номер.`)
        if (n) grid[group.fights[k].id + slots[j]] = String(n)
      })
    })
  })
  return grid
}

function numbersFor(grid: Grid, groups: Group[], slots: Role[], teamCount: number) {
  const entries = []
  const numbers = new Set<number>()
  for (const group of groups) {
    for (const [i, fight] of group.fights.entries()) {
      const used = new Set<number>()
      for (const teamRole of slots) {
        const value = grid[fight.id + teamRole]
        if (!value && teamRole === slots.at(-1)) continue
        const drawNumber = Number(value)
        if (!Number.isInteger(drawNumber) || drawNumber < 1 || drawNumber > 2147483647) {
          throw new Error(
            `${group.title}, комната ${room(i)} — укажите положительный целый номер для роли «${roles[teamRole]}».`,
          )
        }
        if (used.has(drawNumber))
          throw new Error(`${group.title} — в комнате ${room(i)} номер ${drawNumber} указан дважды.`)
        used.add(drawNumber)
        numbers.add(drawNumber)
        entries.push({ fightID: fight.id, drawNumber, teamRole })
      }
    }
  }
  if (numbers.size > teamCount) throw new Error("В схеме больше разных номеров, чем команд в турнире.")
  return entries
}

export function DrawTable({ feedback, ...props }: Props & { feedback: ReactNode }) {
  const panel = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  const fights = props.groups.flatMap((group) => group.fights)

  function close() {
    if (document.fullscreenElement === panel.current) void document.exitFullscreen()
    else setExpanded(false)
  }

  useEffect(() => {
    const sync = () => setExpanded(document.fullscreenElement === panel.current)
    const escape = (event: KeyboardEvent) => {
      if (expanded && event.key === "Escape" && !event.defaultPrevented) close()
    }
    document.addEventListener("fullscreenchange", sync)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("fullscreenchange", sync)
      document.removeEventListener("keydown", escape)
    }
  }, [expanded])

  async function toggle() {
    if (expanded) return close()
    if (document.fullscreenEnabled && panel.current) {
      try {
        await panel.current.requestFullscreen()
        return
      } catch {
        // Embedded browsers may disallow native fullscreen. Expand within the viewport instead.
      }
    }
    setExpanded(true)
  }

  return (
    <section
      ref={panel}
      className={expanded ? "fixed inset-0 z-[100] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-none!" : ""}
    >
      <DrawForm
        key={JSON.stringify(fights.map((f) => [f.id, f.drawNumbers]))}
        {...props}
        expanded={expanded}
        toggle={toggle}
        feedback={feedback}
      />
    </section>
  )
}

type FormProps = Props & { expanded: boolean; toggle: () => void; feedback: ReactNode }

function DrawLogos({ tournament }: Pick<Props, "tournament">) {
  const logo = webLink(tournament.logoImageUrl)
  const [failed, setFailed] = useState<string>()
  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
      <span role="img" aria-label="МТИ" className={`${headerStyle.logo} bg-text-main! shrink-0`} />
      <LuPlus aria-hidden="true" className="size-6 shrink-0" />
      {logo && failed !== logo ? (
        <img
          src={logo}
          className="h-12 max-w-24 object-contain"
          alt={tournament.title}
          onError={() => setFailed(logo)}
        />
      ) : (
        <span className="font-bold wrap-anywhere">{tournament.title}</span>
      )}
    </div>
  )
}

function DrawForm({
  kind,
  groups,
  tournament,
  slots,
  assigned,
  locked,
  submit,
  expanded,
  toggle,
  feedback,
}: FormProps) {
  const { teams } = tournament
  const saved = groups.flatMap((g) => g.fights.flatMap((f) => f.drawNumbers.map((n) => ({ ...n, fightID: f.id }))))
  const numbers = [...new Set(saved.map((n) => n.number))].sort((a, b) => a - b)
  const initial: Grid = Object.fromEntries(saved.map((n) => [n.fightID + n.role, String(n.number)]))
  const [grid, setGrid] = useState(initial)
  const [editing, setEditing] = useState(!saved.length)
  const [error, setError] = useState("")
  const [selected, setSelected] = useState<Record<number, string>>(() =>
    Object.fromEntries(saved.map((n) => [n.number, n.team?.id ?? ""])),
  )
  const [active, setActive] = useState<number>()
  const used = new Set(Object.values(selected).filter(Boolean))
  const titles = teamTableTitles(kind, teams)
  const complete = numbers.length > 0 && numbers.every((n) => titles.has(selected[n])) && used.size === numbers.length
  const unchanged =
    saved.length > 0 && Object.keys({ ...initial, ...grid }).every((key) => (grid[key] ?? "") === (initial[key] ?? ""))

  async function loadFile(file: File) {
    try {
      const next = readGrid(JSON.parse(await file.text()), groups, slots)
      numbersFor(next, groups, slots, teams.length)
      setGrid(next)
      setError("")
    } catch (e) {
      setError(
        e instanceof SyntaxError
          ? "Не удалось прочитать схему. Проверьте формат JSON."
          : e instanceof Error
            ? e.message
            : String(e),
      )
    }
  }

  function save() {
    if (editing) {
      try {
        const drawNumbers = numbersFor(grid, groups, slots, teams.length)
        setError("")
        submit("numbers", { drawNumbers }, saved.length ? "Заменить всю таблицу жеребьёвки?" : undefined)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      }
    } else if (complete && !locked) {
      const drowResults = numbers.map((number) => ({ number, teamID: selected[number] }))
      submit(
        "draw",
        { drowResults },
        assigned ? "Пересоздать действия и выступления? Назначенных игроков придётся выбрать заново." : undefined,
      )
    }
  }

  return (
    <>
      <div className={s.stack}>
        <div className={s.between}>
          <div className="flex min-w-0 items-center gap-5">
            {expanded && <DrawLogos tournament={tournament} />}
            <h2 className={expanded ? "sr-only sm:not-sr-only" : ""}>
              {editing ? "2. Номера жеребьёвки" : "3. Результаты жеребьёвки"}
            </h2>
          </div>
          <div className={s.row}>
            {!assigned && !editing && (
              <button className="bg-hover" type="button" onClick={() => setEditing(true)}>
                Изменить номера
              </button>
            )}
            <button type="button" className="bg-hover" onClick={toggle}>
              {expanded ? "Свернуть" : "На весь экран"}
            </button>
          </div>
        </div>
        {feedback}
      </div>
      <form className={expanded ? "content-start overflow-auto overscroll-contain p-1" : ""} onSubmit={form(save)}>
        {editing ? (
          <>
            <p>
              Загрузите схему в формате .txt или .json либо введите номера вручную. Столбцы соответствуют комнатам,
              строки — стартовым ролям. Последнюю строку можно оставить пустой.
            </p>
            <label className="bg-hover w-fit cursor-pointer rounded-xl px-4 py-2.5 focus-within:ring-2">
              Загрузить схему
              <input
                type="file"
                accept=".txt,.json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ""
                  if (file) void loadFile(file)
                }}
              />
            </label>
          </>
        ) : expanded && !locked ? null : (
          <p>
            {locked
              ? "Перераспределение заблокировано из-за назначенного жюри, вызовов или оценок."
              : "Выберите команду для каждого номера. Расстановка сразу появится во всех боях. Сохраните результат, когда все номера будут заняты."}
          </p>
        )}
        {error && (
          <div className="text-negative" role="alert">
            {error}
          </div>
        )}
        <div className={editing ? "" : "grid items-start gap-6 lg:grid-cols-[minmax(16rem,3fr)_minmax(0,7fr)]"}>
          {!editing && (
            <div className="min-w-0 space-y-4 lg:sticky lg:top-0">
              <div className="border-border overflow-hidden rounded-2xl border">
                <table className="w-full table-fixed">
                  <thead>
                    <tr className="border-border border-b">
                      <th className="border-border w-12 border-r py-1.5">№</th>
                      <th>Название команды</th>
                    </tr>
                  </thead>
                  <tbody>
                    {numbers.map((n) => (
                      <tr key={n} className={active === n ? "bg-accent-primary-alt" : ""}>
                        <th scope="row" className="border-border border-r font-normal">
                          {n}
                        </th>
                        <td className="p-0.5">
                          <select
                            className="scroll-mt-20 border-0! bg-transparent!"
                            aria-label={`Номер ${n}`}
                            value={selected[n]}
                            disabled={locked}
                            required
                            onFocus={() => setActive(n)}
                            onChange={(e) => {
                              setSelected({ ...selected, [n]: e.target.value })
                              setActive(n)
                            }}
                          >
                            <option value="">Выберите команду</option>
                            {teams.map((team) => (
                              <option
                                key={team.id}
                                value={team.id}
                                disabled={used.has(team.id) && selected[n] !== team.id}
                              >
                                {titles.get(team.id)}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!locked && (
                <button type="submit" disabled={!complete}>
                  Сохранить результаты
                </button>
              )}
            </div>
          )}
          <div className="grid min-w-0 gap-4">
            {groups.map((g) => (
              <div key={g.id} className="border-border min-w-0 scroll-mt-20 overflow-x-auto rounded-2xl border">
                <table
                  className="w-full table-fixed text-center text-sm"
                  style={{ minWidth: 7 + g.fights.length * (editing ? 4 : 6) + "rem" }}
                >
                  <caption className="border-border border-b py-1.5 text-base font-bold">{g.title}</caption>
                  <thead>
                    <tr className="border-border border-b">
                      <th className="w-28 py-1">Роль</th>
                      {g.fights.map((f, i) => (
                        <th key={f.id} className="border-border border-l">
                          {room(i)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {slots.map((role, j) => (
                      <tr key={role}>
                        <th scope="row" className="py-1 font-normal">
                          {roles[role]}
                        </th>
                        {g.fights.map((f, i) => {
                          const key = f.id + role
                          const number = Number(grid[key])
                          const title = titles.get(selected[number])
                          return (
                            <td
                              key={key}
                              className={`border-border border-l p-1 wrap-anywhere ${!editing && active === number ? "bg-accent-primary-alt font-semibold" : ""}`}
                            >
                              {editing ? (
                                <input
                                  aria-label={`${g.title}, комната ${room(i)}, ${roles[role]}`}
                                  className="scroll-mt-20 p-1! text-center"
                                  type="number"
                                  min={1}
                                  required={j < slots.length - 1}
                                  placeholder="—"
                                  value={grid[key] ?? ""}
                                  onChange={(e) => {
                                    setError("")
                                    setGrid({ ...grid, [key]: e.target.value })
                                  }}
                                />
                              ) : title ? (
                                <>
                                  <span className="text-text-alt mr-1 text-xs">{number}</span>
                                  {title}
                                </>
                              ) : (
                                number || "—"
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
        {editing && !assigned && (
          <div className={s.row}>
            <button type="submit" disabled={unchanged}>
              Сохранить номера
            </button>
            {!!saved.length && (
              <>
                <button
                  type="button"
                  className="bg-hover"
                  onClick={() => {
                    setEditing(false)
                    setGrid(initial)
                    setError("")
                  }}
                >
                  Отмена
                </button>
                <button
                  type="button"
                  className={s.danger}
                  onClick={() => submit("numbers", { drawNumbers: [] }, "Очистить номера всех отборочных боёв?")}
                >
                  Очистить таблицу
                </button>
              </>
            )}
          </div>
        )}
      </form>
    </>
  )
}

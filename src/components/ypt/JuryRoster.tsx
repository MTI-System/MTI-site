import { juryRoles, type Juror } from "@/api/ypt/model"

function JurorCard({ person }: { person: Juror }) {
  const { juryRole: role } = person
  const host = role === "HOST" || role === "JURY_HOST"

  return (
    <li
      className={`text-text-main flex min-w-0 items-center gap-3 rounded-2xl border p-3.5 text-left ${
        host
          ? "border-indigo-300 bg-indigo-50 dark:border-indigo-700 dark:bg-indigo-950/60"
          : "border-border/50 bg-bg-alt"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex size-12 shrink-0 items-center justify-center rounded-full font-semibold uppercase ${
          host ? "bg-accent-primary text-white" : "bg-hover text-text-main"
        }`}
      >
        {person.secondName[0]}
        {person.firstName[0]}
      </span>
      <div className="min-w-0 wrap-anywhere">
        <div className="font-semibold">{person.secondName}</div>
        <div className="text-sm">
          {person.firstName} {person.thirdName}
        </div>
        <span
          className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-medium ${
            host ? "bg-accent-primary text-white" : "bg-accent-primary-alt text-accent-primary dark:text-indigo-200"
          }`}
        >
          {juryRoles[role]}
        </span>
      </div>
    </li>
  )
}

const grid = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-3"

export function JuryRoster({ jury, compact = false }: { jury: Juror[]; compact?: boolean }) {
  if (!jury.length) return <p className="text-text-alt py-3 text-center text-sm">Жюри ещё не назначено</p>
  return (
    <ol className={compact ? "grid gap-2" : grid} aria-label="Состав жюри">
      {jury.map((j) => (
        <JurorCard key={j.id} person={j} />
      ))}
    </ol>
  )
}

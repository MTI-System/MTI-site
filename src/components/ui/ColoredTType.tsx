"use client"
import { useAppSelector } from "@/redux_stores/Global/tournamentTypeRedixStore"

export function CurrentTournamentType({ className }: { className?: string }) {
  const { tt, availableTournamentTypes } = useAppSelector((state) => state.searchParams)
  const current = availableTournamentTypes?.find((type) => type.id === tt)
  return <ColoredTType ttName={current?.name ?? "ТЮФ"} ttColor={current?.color ?? "#000000"} className={className} />
}

export default function ColoredTType({
  ttName,
  ttColor,
  className,
}: {
  ttName: string
  ttColor: string
  className?: string
}) {
  return (
    <div className={className}>
      {ttName.slice(0, 2)}
      <span style={{ color: ttColor }}>{ttName.slice(2)}</span>
    </div>
  )
}

import { TournamentAdmin } from "@/components/ypt/TournamentPage"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <TournamentAdmin kind="bobr-trophy-ypt" id={(await params).id} />
}

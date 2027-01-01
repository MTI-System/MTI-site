import { TournamentPage, type Route } from "@/components/ypt/TournamentPage"
export default async function Page({ params }: { params: Promise<Route> }) {
  return <TournamentPage kind="bobr-trophy-ypt" route={await params} />
}

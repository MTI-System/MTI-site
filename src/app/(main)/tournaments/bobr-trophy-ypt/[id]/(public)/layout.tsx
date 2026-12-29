import type { ReactNode } from "react"
import { TournamentLayout } from "@/components/ypt/TournamentPage"

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  return (
    <TournamentLayout kind="bobr-trophy-ypt" id={(await params).id}>
      {children}
    </TournamentLayout>
  )
}

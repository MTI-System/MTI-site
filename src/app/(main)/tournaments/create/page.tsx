import { notFound } from "next/navigation"
import { session } from "@/api/oidc/server"
import { canCreate, stf } from "@/api/ypt/model"
import { Create } from "@/components/ypt/Admin"
export default async function Page({ searchParams }: { searchParams: Promise<{ tt?: string }> }) {
  if (!canCreate((await session())?.profile)) notFound()
  return (
    <Create
      initialKind={Number((await searchParams).tt) === stf.id ? "russian-spt" : "siberian-ypt"}
      defaultYear={new Date().getFullYear()}
    />
  )
}

import { notFound } from "next/navigation"
import { session } from "@/api/oidc/server"
import { canCreate } from "@/api/ypt/model"
import { Create } from "@/components/ypt/Admin"
export default async function Page() {
  if (!canCreate((await session())?.profile)) notFound()
  return <Create defaultYear={new Date().getFullYear()} />
}

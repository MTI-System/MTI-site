import { session } from "@/api/oidc/server"
import { modules, owns, type Kind } from "@/api/ypt/model"
import { tournament } from "@/api/ypt/server"

export async function GET(_request: Request, { params }: RouteContext<"/api/ypt/[kind]/[id]">) {
  const { kind, id } = await params
  if (!Object.hasOwn(modules, kind) || !/^\d+$/.test(id)) return new Response(null, { status: 404 })

  const user = await session()
  if (!user) return new Response(null, { status: 401 })
  let data
  try {
    data = await tournament(kind as Kind, id)
  } catch {
    return new Response(null, { status: 502 })
  }
  if (!data || !owns(user.profile, data.globalID)) return new Response(null, { status: 404 })
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } })
}

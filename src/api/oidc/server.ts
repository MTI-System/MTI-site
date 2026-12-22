import "server-only"
import * as oidc from "openid-client"
import { cookies } from "next/headers"
import type { NextResponse } from "next/server"
import { cache } from "react"
import { z } from "zod"

export const issuer = new URL(process.env.AUTHORIZATION_SERVER_ISSUER ?? "http://localhost:9000")
export const callback = new URL(
  process.env.AUTHORIZATION_SERVER_REDIRECT_URI ?? "http://localhost:3000/api/auth/callback",
)
export const cookieOptions = {
  httpOnly: true,
  secure: callback.protocol === "https:",
  sameSite: "lax",
  path: "/",
} as const
export const sessionCookie = "mtiyt_access"
export const refreshCookie = "mtiyt_refresh"
export const flowCookie = "mtiyt_login"

export function setTokens(response: NextResponse, tokens: oidc.TokenEndpointResponse) {
  // Leave time for the request to reach UserInfo and GraphQL before the JWT expires.
  const ttl = tokens.expires_in
  const maxAge = ttl === undefined ? undefined : ttl - Math.min(10, Math.floor(ttl / 10))
  response.cookies.set(sessionCookie, tokens.access_token, { ...cookieOptions, maxAge })
  if (tokens.refresh_token) response.cookies.set(refreshCookie, tokens.refresh_token, cookieOptions)
}

export function configuration() {
  const secret = process.env.AUTHORIZATION_SERVER_CLIENT_SECRET
  return oidc.discovery(
    issuer,
    process.env.AUTHORIZATION_SERVER_CLIENT_ID ?? "backend-client",
    secret,
    oidc.ClientSecretBasic(secret),
    { execute: issuer.hostname === "localhost" || issuer.hostname === "127.0.0.1" ? [oidc.allowInsecureRequests] : [] },
  )
}
const profile = z.object({
  sub: z.string(),
  globalPermissions: z.array(z.string()),
  tournamentPermissions: z.array(
    z.object({ tournamentId: z.union([z.number(), z.string()]), permissions: z.array(z.string()) }),
  ),
})
export const session = cache(async () => {
  const token = (await cookies()).get(sessionCookie)?.value
  if (!token) return null
  const response = await fetch(new URL("/userinfo", issuer), {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    redirect: "error",
  }).catch(() => null)
  if (!response?.ok) return null
  const result = profile.safeParse(await response.json())
  return result.success ? { token, profile: result.data } : null
})

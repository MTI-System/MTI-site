import "server-only"
import * as oidc from "openid-client"
import { cookies } from "next/headers"
import type { NextResponse } from "next/server"
import { cache } from "react"
import { z } from "zod"

export const authorizationServer = new URL(process.env.AUTHORIZATION_SERVER_ISSUER ?? "http://localhost:9000")
const userInfoUrl = new URL("/userinfo", authorizationServer)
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

export async function configuration() {
  const clientId = process.env.AUTHORIZATION_SERVER_CLIENT_ID ?? "backend-client"
  const secret = process.env.AUTHORIZATION_SERVER_CLIENT_SECRET
  const auth = oidc.ClientSecretBasic(secret)

  const local = authorizationServer.hostname === "localhost" || authorizationServer.hostname === "127.0.0.1"
  const development = process.env.NODE_ENV === "development"
  const allowHttp = authorizationServer.protocol === "http:" && (local || development)
  const allowDockerIssuer = development || authorizationServer.href === "https://sso.mtiyt.ru/"
  const discoveryUrl = allowDockerIssuer
    ? new URL(".well-known/openid-configuration", authorizationServer)
    : authorizationServer
  const discovered = await oidc.discovery(discoveryUrl, clientId, secret, auth, {
    execute: allowHttp ? [oidc.allowInsecureRequests] : [],
  })

  // Direct discovery URLs require us to check the issuer explicitly.
  const { issuer } = discovered.serverMetadata()
  if (new URL(issuer).href === authorizationServer.href) {
    if (allowHttp && !local) oidc.enableNonRepudiationChecks(discovered)
    return discovered
  }
  if (!allowDockerIssuer || issuer !== "http://authorization:8080") throw new Error("Unexpected OIDC issuer")

  // Keep the signed issuer, but reach the container through the configured host and port.
  const config = new oidc.Configuration(
    {
      issuer,
      authorization_endpoint: new URL("/oauth2/authorize", authorizationServer).href,
      token_endpoint: new URL("/oauth2/token", authorizationServer).href,
      jwks_uri: new URL("/oauth2/jwks", authorizationServer).href,
      userinfo_endpoint: userInfoUrl.href,
    },
    clientId,
    secret,
    auth,
  )
  if (allowHttp) oidc.allowInsecureRequests(config)
  oidc.enableNonRepudiationChecks(config)
  return config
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
  const response = await fetch(userInfoUrl, {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    redirect: "error",
  }).catch(() => null)
  if (!response?.ok) return null
  const result = profile.safeParse(await response.json())
  return result.success ? { token, profile: result.data } : null
})

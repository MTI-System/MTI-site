import { NextRequest, NextResponse } from "next/server"
import * as oidc from "openid-client"
import { configuration, refreshCookie, sessionCookie, setTokens } from "@/api/oidc/server"

// Concurrent navigations must not exchange a rotating refresh token twice.
const exchanges = new Map<string, Promise<oidc.TokenEndpointResponse>>()

function renew(refreshToken: string) {
  const pending = exchanges.get(refreshToken)
  if (pending) return pending
  const exchange = configuration()
    .then((client) => oidc.refreshTokenGrant(client, refreshToken))
    .finally(() => exchanges.delete(refreshToken))
  exchanges.set(refreshToken, exchange)
  return exchange
}

export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(refreshCookie)?.value
  if (!refreshToken || request.cookies.has(sessionCookie)) return NextResponse.next()

  try {
    const tokens = await renew(refreshToken)
    // Forward the new access token to the current render or server action without replaying the POST.
    request.cookies.set(sessionCookie, tokens.access_token)
    if (tokens.refresh_token) request.cookies.set(refreshCookie, tokens.refresh_token)
    const response = NextResponse.next({ request: { headers: request.headers } })
    setTokens(response, tokens)
    return response
  } catch (error) {
    const response = NextResponse.next()
    if (error instanceof oidc.ResponseBodyError && error.error === "invalid_grant") {
      response.cookies.delete(refreshCookie)
      response.cookies.delete(sessionCookie)
    }
    return response
  }
}

export const config = {
  matcher: ["/((?!api/auth/|_next/|favicon.ico|robots.txt|sitemap.xml|login$|register$).*)"],
}

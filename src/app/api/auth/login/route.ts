import * as oidc from "openid-client"
import { NextRequest, NextResponse } from "next/server"
import { callback, configuration, cookieOptions, flowCookie } from "@/api/oidc/server"

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("redirect") || "/tournaments"
  const path =
    /^[a-zA-Z0-9_/?=&.%-]+$/.test(target) && !target.startsWith("//") ? "/" + target.replace(/^\//, "") : "/tournaments"
  const state = oidc.randomState()
  const verifier = oidc.randomPKCECodeVerifier()
  const nonce = oidc.randomNonce()
  const url = oidc.buildAuthorizationUrl(await configuration(), {
    redirect_uri: callback.href,
    scope: "openid profile",
    state,
    nonce,
    code_challenge_method: "S256",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
  })
  const response = NextResponse.redirect(url)
  response.cookies.set(flowCookie, JSON.stringify({ state, verifier, nonce, path }), { ...cookieOptions, maxAge: 600 })
  return response
}

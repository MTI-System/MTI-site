import * as oidc from "openid-client"
import { NextRequest, NextResponse } from "next/server"
import { callback, configuration, flowCookie, refreshCookie, setTokens } from "@/api/oidc/server"

export async function GET(request: NextRequest) {
  try {
    const flow = JSON.parse(request.cookies.get(flowCookie)?.value ?? "null")
    if (!flow?.state || !flow.verifier || !flow.nonce || !process.env.AUTHORIZATION_SERVER_CLIENT_SECRET)
      throw new Error()
    const url = new URL(callback)
    url.search = request.nextUrl.search
    const tokens = await oidc.authorizationCodeGrant(await configuration(), url, {
      expectedState: flow.state,
      expectedNonce: flow.nonce,
      pkceCodeVerifier: flow.verifier,
      idTokenExpected: true,
    })
    const target = new URL(flow.path, callback)
    const response = NextResponse.redirect(target.origin === callback.origin ? target : new URL("/", callback))
    response.cookies.delete(flowCookie)
    if (!tokens.refresh_token) response.cookies.delete(refreshCookie)
    setTokens(response, tokens)
    return response
  } catch {
    const response = NextResponse.redirect(new URL("/login?error=oauth", callback))
    response.cookies.delete(flowCookie)
    return response
  }
}

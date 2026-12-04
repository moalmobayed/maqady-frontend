import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  ACCOUNT_KIND_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REMEMBER_ME_COOKIE,
  SESSION_COOKIE_NAMES,
  accessTokenNeedsRefresh,
  clearSessionCookies,
  isAccountKind,
  refreshSession,
  writeSessionCookies,
} from "@/lib/auth/session-tokens";

/**
 * Keeps a signed-in user signed in: when the access token is missing or about to expire and a
 * refresh token is present, exchange it for a new pair before the page or route renders. The
 * new cookies go both on the response (for the browser) and on this request (so the render
 * already sees them). A session the backend ended clears the cookies.
 */
export async function proxy(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!refreshToken || !accessTokenNeedsRefresh(accessToken)) {
    return NextResponse.next();
  }

  const storedKind = request.cookies.get(ACCOUNT_KIND_COOKIE)?.value;
  const kind = isAccountKind(storedKind) ? storedKind : "customer";
  const rememberMe = request.cookies.get(REMEMBER_ME_COOKIE)?.value === "1";

  const result = await refreshSession(refreshToken, kind);
  if (result.kind === "unchanged") return NextResponse.next();

  if (result.kind === "ended") {
    for (const name of SESSION_COOKIE_NAMES) request.cookies.delete(name);
    const response = NextResponse.next({ request: { headers: request.headers } });
    clearSessionCookies(response.cookies);
    return response;
  }

  request.cookies.set(ACCESS_TOKEN_COOKIE, result.tokens.accessToken);
  request.cookies.set(REFRESH_TOKEN_COOKIE, result.tokens.refreshToken);
  const response = NextResponse.next({ request: { headers: request.headers } });
  writeSessionCookies(response.cookies, result.tokens, kind, rememberMe);
  return response;
}

export const config = {
  matcher: [
    // Every page and route handler (sign-out too, so it can end the backend session), but not
    // static files or images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};

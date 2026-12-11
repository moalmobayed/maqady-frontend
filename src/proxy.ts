import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  ACCOUNT_KIND_COOKIE,
  REFRESH_TOKEN_COOKIE,
  REMEMBER_ME_COOKIE,
  SESSION_COOKIE_NAMES,
  type SessionTokens,
  type AccountKind,
  accessTokenNeedsRefresh,
  clearSessionCookies,
  isAccountKind,
  refreshSession,
  writeSessionCookies,
} from "@/lib/auth/session-tokens";
import { isPublicAdminPage } from "@/lib/auth/public-admin-pages";

type RefreshedSession = {
  tokens: SessionTokens;
  kind: AccountKind;
  rememberMe: boolean;
};

function enforceWorkspace(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const storedKind = request.cookies.get(ACCOUNT_KIND_COOKIE)?.value;
  const kind = isAccountKind(storedKind) ? storedKind : null;
  const isAdminPage =
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    !isPublicAdminPage(pathname);
  const isAdminApi =
    pathname === "/api/admin" || pathname.startsWith("/api/admin/");
  const isAdminWorkspace = isAdminPage || isAdminApi;

  if (pathname === "/api/auth/logout" && request.method === "POST") {
    return null;
  }

  if (!accessToken) {
    if (isAdminPage) {
      return NextResponse.redirect(
        new URL("/login?returnTo=%2Fadmin", request.url),
      );
    }
    if (isAdminApi) {
      return NextResponse.json(
        { message: "Sign in with a staff account to access this resource." },
        { status: 401 },
      );
    }
    return null;
  }

  if (!isAdminWorkspace || kind === "staff") return null;

  if (isAdminPage) {
    return kind === "customer"
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.redirect(
          new URL("/login?returnTo=%2Fadmin", request.url),
        );
  }

  return NextResponse.json(
    {
      message:
        kind === "customer"
          ? "Customer sessions cannot access staff resources."
          : "Sign in with a staff account to access this resource.",
    },
    { status: kind === "customer" ? 403 : 401 },
  );
}

/**
 * Keeps a signed-in user signed in: when the access token is missing or about to expire and a
 * refresh token is present, exchange it for a new pair before the page or route renders. The
 * new cookies go both on the response (for the browser) and on this request (so the render
 * already sees them). A session the backend ended clears the cookies.
 */
export async function proxy(request: NextRequest) {
  const next = () => {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-app-pathname", request.nextUrl.pathname);
    return NextResponse.next({ request: { headers: requestHeaders } });
  };

  const { pathname } = request.nextUrl;
  const isAdminWorkspace =
    ((pathname === "/admin" || pathname.startsWith("/admin/")) &&
      !isPublicAdminPage(pathname)) ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");
  const storedKind = request.cookies.get(ACCOUNT_KIND_COOKIE)?.value;
  if (isAdminWorkspace && storedKind !== "staff") {
    const response = enforceWorkspace(request);
    if (response) return response;
  }

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  let refreshedSession: RefreshedSession | null = null;
  let sessionEnded = false;

  if (
    refreshToken &&
    accessTokenNeedsRefresh(accessToken) &&
    isAccountKind(storedKind)
  ) {
    const rememberMe = request.cookies.get(REMEMBER_ME_COOKIE)?.value === "1";
    const result = await refreshSession(refreshToken, storedKind);
    if (result.kind === "ended") {
      for (const name of SESSION_COOKIE_NAMES) request.cookies.delete(name);
      sessionEnded = true;
    } else if (result.kind === "refreshed") {
      request.cookies.set(ACCESS_TOKEN_COOKIE, result.tokens.accessToken);
      request.cookies.set(REFRESH_TOKEN_COOKIE, result.tokens.refreshToken);
      refreshedSession = {
        tokens: result.tokens,
        kind: storedKind,
        rememberMe,
      };
    }
  }

  const response = enforceWorkspace(request) ?? next();
  if (refreshedSession) {
    writeSessionCookies(
      response.cookies,
      refreshedSession.tokens,
      refreshedSession.kind,
      refreshedSession.rememberMe,
    );
  }
  if (sessionEnded) clearSessionCookies(response.cookies);
  return response;
}

export const config = {
  matcher: [
    // Every page and route handler (sign-out too, so it can end the backend session), but not
    // static files or images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};

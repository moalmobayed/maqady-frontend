// Shared by `src/proxy.ts` and the auth route handlers, so it must not import "server-only"
// or `next/headers`.

export type AccountKind = "customer" | "staff";

export type SessionTokens = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

type CookieOptions = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  expires?: Date;
  maxAge?: number;
};

/** Anything that can set a cookie: `cookies()`, `NextResponse.cookies`. */
export type CookieWriter = {
  set(name: string, value: string, options: CookieOptions): unknown;
};

export const ACCESS_TOKEN_COOKIE = "maqady_access_token";
export const REFRESH_TOKEN_COOKIE = "maqady_refresh_token";
/** `customer` or `staff`: which refresh route the refresh token belongs to. */
export const ACCOUNT_KIND_COOKIE = "maqady_account_kind";
/** Present ("1") when the sign-in ticked "Remember me": the cookies outlive the browser. */
export const REMEMBER_ME_COOKIE = "maqady_remember_me";

export const SESSION_COOKIE_NAMES = [
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  ACCOUNT_KIND_COOKIE,
  REMEMBER_ME_COOKIE,
] as const;

/** Refresh this long before the access token expires, so a request never races its expiry. */
const REFRESH_LEEWAY_MS = 60_000;
const REFRESH_TIMEOUT_MS = 10_000;
const DEFAULT_API_BASE_URL = "https://maqady-backend.vercel.app/api/v1";

function baseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}

/**
 * Writes the session cookies. With "Remember me" they persist until the session ends; without,
 * they are browser-session cookies, gone when the browser closes (the backend session also ends
 * after 1 day).
 */
export function writeSessionCookies(
  jar: CookieWriter,
  tokens: SessionTokens,
  kind: AccountKind,
  rememberMe: boolean,
): void {
  const options = baseOptions();
  const persistent = (expiresAt: string): CookieOptions =>
    rememberMe ? { ...options, expires: new Date(expiresAt) } : options;

  jar.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, persistent(tokens.accessTokenExpiresAt));
  jar.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, persistent(tokens.refreshTokenExpiresAt));
  jar.set(ACCOUNT_KIND_COOKIE, kind, persistent(tokens.refreshTokenExpiresAt));
  if (rememberMe) {
    jar.set(REMEMBER_ME_COOKIE, "1", persistent(tokens.refreshTokenExpiresAt));
  } else {
    jar.set(REMEMBER_ME_COOKIE, "", { ...options, maxAge: 0 });
  }
}

export function clearSessionCookies(jar: CookieWriter): void {
  const options = { ...baseOptions(), maxAge: 0 };
  for (const name of SESSION_COOKIE_NAMES) jar.set(name, "", options);
}

export function isAccountKind(value: unknown): value is AccountKind {
  return value === "customer" || value === "staff";
}

/**
 * True when the access token is missing, unreadable or expires within a minute. Reads `exp`
 * only to decide when to refresh; the backend verifies the signature on every request.
 */
export function accessTokenNeedsRefresh(accessToken: string | undefined): boolean {
  if (!accessToken) return true;
  const payload = accessToken.split(".")[1];
  if (!payload) return true;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims: unknown = JSON.parse(atob(base64));
    if (typeof claims !== "object" || claims === null || !("exp" in claims)) return true;
    const exp = (claims as { exp: unknown }).exp;
    return typeof exp !== "number" || exp * 1000 - Date.now() <= REFRESH_LEEWAY_MS;
  } catch {
    return true;
  }
}

/** The backend API base URL: https only, except http for local development. */
export function getApiBaseUrl(): URL | null {
  const raw = process.env.MAQADY_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;
  try {
    const url = new URL(raw);
    const allowsHttp = process.env.NODE_ENV !== "production" && url.protocol === "http:";
    if (url.protocol !== "https:" && !allowsHttp) return null;
    return new URL(`${url.toString().replace(/\/+$/, "")}/`);
  } catch {
    return null;
  }
}

export function apiUrl(path: string): URL | null {
  const base = getApiBaseUrl();
  return base ? new URL(path, base) : null;
}

export type RefreshResult =
  | { kind: "refreshed"; tokens: SessionTokens }
  /** The session is over (expired, revoked, blocked, deactivated): sign the user out. */
  | { kind: "ended" }
  /** A retry, a race with another tab, or the API is down: leave the cookies as they are. */
  | { kind: "unchanged" };

/** Exchanges the refresh token at the refresh route of its account kind. */
export async function refreshSession(
  refreshToken: string,
  kind: AccountKind,
): Promise<RefreshResult> {
  const endpoint = apiUrl(kind === "staff" ? "admin/auth/tokens" : "auth/tokens");
  if (!endpoint) return { kind: "unchanged" };

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
  } catch {
    return { kind: "unchanged" };
  }

  if (response.status === 401 || response.status === 403 || response.status === 400) {
    return { kind: "ended" };
  }
  if (!response.ok) return { kind: "unchanged" };

  try {
    const payload: unknown = await response.json();
    return isSessionTokens(payload)
      ? { kind: "refreshed", tokens: payload }
      : { kind: "unchanged" };
  } catch {
    return { kind: "unchanged" };
  }
}

function isDateString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function isSessionTokens(value: unknown): value is SessionTokens {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.accessToken === "string" &&
    record.accessToken.length > 0 &&
    isDateString(record.accessTokenExpiresAt) &&
    typeof record.refreshToken === "string" &&
    record.refreshToken.length > 0 &&
    isDateString(record.refreshTokenExpiresAt)
  );
}

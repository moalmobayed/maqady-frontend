import { cookies } from "next/headers";
import { authJson } from "@/lib/auth/http";
import { clearAuthSessionCookies } from "@/lib/auth/session-cookies";
import {
  ACCESS_TOKEN_COOKIE,
  ACCOUNT_KIND_COOKIE,
  apiUrl,
} from "@/lib/auth/session-tokens";

const SIGN_OUT_TIMEOUT_MS = 5_000;

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return authJson(
      { message: "This request could not be verified. Please try again." },
      403,
    );
  }

  await endBackendSession();
  await clearAuthSessionCookies();
  return authJson({ message: "Signed out." });
}

/**
 * Ends the session on the backend too, so its refresh token (up to 30 days with "Remember me")
 * stops working. Best effort: the cookies are cleared whatever the answer.
 */
async function endBackendSession(): Promise<void> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return;

  const kind = cookieStore.get(ACCOUNT_KIND_COOKIE)?.value;
  const endpoint = apiUrl(
    kind === "staff" ? "admin/auth/sessions/current" : "auth/sessions/current",
  );
  if (!endpoint) return;

  try {
    await fetch(endpoint, {
      method: "DELETE",
      cache: "no-store",
      headers: { authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(SIGN_OUT_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Backend sign-out request failed:", error);
  }
}

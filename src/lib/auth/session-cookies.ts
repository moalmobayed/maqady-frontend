import "server-only";
import { cookies } from "next/headers";
import { clearSessionCookies, writeSessionCookies } from "./session-tokens";
import type { AuthSession } from "./types";

export async function setAuthSessionCookies(
  session: AuthSession,
  rememberMe: boolean,
): Promise<void> {
  writeSessionCookies(await cookies(), session, session.kind, rememberMe);
}

export async function clearAuthSessionCookies(): Promise<void> {
  clearSessionCookies(await cookies());
}

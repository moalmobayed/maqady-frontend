import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  parseAdminActivityPage,
  type AdminActivityResult,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

export async function getAdminActivity(
  cursor?: string,
): Promise<AdminActivityResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl("admin/activity");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The activity log service is not configured correctly.",
    };
  }

  if (cursor) endpoint.searchParams.set("cursor", cursor);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin activity request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the activity log service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin activity API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view the activity log."
          : "The activity log service couldn't load this page. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin activity API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The activity log service returned an unreadable response.",
    };
  }

  const data = parseAdminActivityPage(payload);
  if (!data) {
    console.error("Admin activity API response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The activity log service returned incomplete information.",
    };
  }

  return { ok: true, data };
}

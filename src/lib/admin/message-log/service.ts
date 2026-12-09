import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  isAdminMessageDetail,
  isAdminMessageLogPage,
  type AdminMessageApiResult,
  type AdminMessageDetail,
  type AdminMessageLogPage,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

async function getAdminMessages<T>(
  endpoint: URL | null,
  isValid: (value: unknown) => value is T,
  label: string,
): Promise<AdminMessageApiResult<T>> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The message log service is not configured correctly.",
    };
  }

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
    console.error(`Admin message ${label} request failed:`, error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the message log service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error(`Admin message ${label} API returned an unsuccessful response:`, {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view the message log."
          : "The message log service couldn't load this data. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error(`Admin message ${label} API returned invalid JSON:`, error);
    return {
      ok: false,
      status: 502,
      message: "The message log service returned an unreadable response.",
    };
  }

  if (!isValid(payload)) {
    console.error(`Admin message ${label} response did not match its contract.`);
    return {
      ok: false,
      status: 502,
      message: "The message log service returned incomplete information.",
    };
  }

  return { ok: true, data: payload };
}

export async function getAdminMessagesPage(
  cursor?: string,
): Promise<AdminMessageApiResult<AdminMessageLogPage>> {
  const endpoint = apiUrl("admin/messages");
  if (cursor && endpoint) endpoint.searchParams.set("cursor", cursor);

  return getAdminMessages(
    endpoint,
    isAdminMessageLogPage,
    "list",
  );
}

export async function getAdminMessageById(
  id: number,
): Promise<AdminMessageApiResult<AdminMessageDetail>> {
  return getAdminMessages(
    apiUrl(`admin/messages/${id}`),
    isAdminMessageDetail,
    `detail ${id}`,
  );
}

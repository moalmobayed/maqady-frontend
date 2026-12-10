import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { apiErrorFrom } from "@/lib/http/client";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import {
  isAdminMessageDetail,
  isAdminMessageLogPage,
  type AdminMessageApiResult,
  type AdminMessageDetail,
  type AdminMessageLogPage,
} from "./types";

async function getAdminMessages<T>(
  path: string,
  params: URLSearchParams | undefined,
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

  let response: BackendResponse;
  try {
    response = await backendRequest(path, { accessToken, params });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The message log service is not configured correctly.",
      };
    }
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
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view the message log."
          : response.status === 400
            ? apiErrorFrom(400, response.data, "These message filters aren't valid.").message
            : "The message log service couldn't load this data. Please try again.",
    };
  }

  const payload = response.data;
  if (typeof payload !== "object" || payload === null) {
    console.error(`Admin message ${label} API returned a non-JSON response.`);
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

/** One page of the message log; `params` are the page, sort and filters to forward. */
export async function getAdminMessagesPage(
  params: URLSearchParams,
): Promise<AdminMessageApiResult<AdminMessageLogPage>> {
  return getAdminMessages(
    "admin/messages",
    params,
    isAdminMessageLogPage,
    "list",
  );
}

export async function getAdminMessageById(
  id: number,
): Promise<AdminMessageApiResult<AdminMessageDetail>> {
  return getAdminMessages(
    `admin/messages/${id}`,
    undefined,
    isAdminMessageDetail,
    `detail ${id}`,
  );
}

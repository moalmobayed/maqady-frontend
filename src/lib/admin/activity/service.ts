import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { apiErrorFrom } from "@/lib/http/client";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import {
  parseAdminActivityPage,
  type AdminActivityResult,
} from "./types";

/** Loads one page of the activity log; `params` are the page, sort and filters to forward. */
export async function getAdminActivity(
  params: URLSearchParams,
): Promise<AdminActivityResult> {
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
    response = await backendRequest("admin/activity", { accessToken, params });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The activity log service is not configured correctly.",
      };
    }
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
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view the activity log."
          : response.status === 400
            ? apiErrorFrom(400, response.data, "These activity filters aren't valid.").message
            : "The activity log service couldn't load this page. Please try again.",
    };
  }

  if (typeof response.data !== "object" || response.data === null) {
    console.error("Admin activity API returned a non-JSON response.");
    return {
      ok: false,
      status: 502,
      message: "The activity log service returned an unreadable response.",
    };
  }

  const data = parseAdminActivityPage(response.data);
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

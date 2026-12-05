import "server-only";
import { cookies } from "next/headers";
import {
  ACCESS_TOKEN_COOKIE,
  apiUrl,
} from "@/lib/auth/session-tokens";
import {
  mapAdminOverviewResponse,
  type AdminOverviewData,
  type AdminOverviewPeriod,
} from "./overview-data";

const REQUEST_TIMEOUT_MS = 15_000;

export type AdminOverviewResult =
  | { ok: true; data: AdminOverviewData }
  | { ok: false; status: number; message: string };

export async function getAdminOverview(
  period: AdminOverviewPeriod,
  theaterId?: number,
): Promise<AdminOverviewResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl("admin/overview");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The overview service is not configured correctly.",
    };
  }

  endpoint.searchParams.set("period", period);
  if (theaterId !== undefined) {
    endpoint.searchParams.set("theaterId", String(theaterId));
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
    console.error("Admin overview request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the overview service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin overview API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view this overview."
          : "The overview service couldn't load this data. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin overview API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The overview service returned an unreadable response.",
    };
  }

  try {
    return { ok: true, data: mapAdminOverviewResponse(payload) };
  } catch (error) {
    console.error("Admin overview API response did not match its contract:", error);
    return {
      ok: false,
      status: 502,
      message: "The overview service returned incomplete information.",
    };
  }
}

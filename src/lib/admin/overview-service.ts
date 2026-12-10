import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { apiErrorFrom } from "@/lib/http/client";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import {
  mapAdminOverviewResponse,
  type AdminOverviewData,
  type AdminOverviewPeriod,
} from "./overview-data";

/** A long export can take a while to build. */
const CSV_EXPORT_TIMEOUT_MS = 120_000;

export type AdminOverviewCsvParams = {
  period?: AdminOverviewPeriod;
  dateFrom?: string;
  dateTo?: string;
  theaterId?: number;
};

export type AdminOverviewCsvResult =
  | {
      ok: true;
      body: ArrayBuffer;
      contentType: string;
      /** The API's Content-Disposition, when it named the file. */
      disposition: string | null;
    }
  | { ok: false; status: number; message: string };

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

  let response: BackendResponse;
  try {
    response = await backendRequest("admin/overview", {
      accessToken,
      params: { period, theaterId },
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The overview service is not configured correctly.",
      };
    }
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
      requestId: response.headers["x-request-id"],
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

  const payload = response.data;
  if (typeof payload !== "object" || payload === null) {
    console.error("Admin overview API returned a non-JSON response.");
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

export async function exportAdminOverviewCsv(
  params: AdminOverviewCsvParams,
): Promise<AdminOverviewCsvResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  let response: BackendResponse<ArrayBuffer | null>;
  try {
    response = await backendRequest<ArrayBuffer | null>("admin/exports/overview.csv", {
      accessToken,
      params: {
        period: params.period,
        dateFrom: params.dateFrom,
        dateTo: params.dateTo,
        theaterId: params.theaterId,
      },
      headers: { accept: "text/csv, application/json" },
      responseType: "arraybuffer",
      timeoutMs: CSV_EXPORT_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The overview export service is not configured correctly.",
      };
    }
    console.error("Admin overview CSV export request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the overview export service. Please try again.",
    };
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = response.data ? JSON.parse(Buffer.from(response.data).toString("utf8")) : null;
    } catch {
      payload = null;
    }

    console.error("Admin overview CSV export failed:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });

    const fallback =
      response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to export this overview."
        : `The overview export failed (HTTP ${response.status}). Please try again.`;
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message: apiErrorFrom(response.status, payload, fallback).message,
    };
  }

  const contentType = String(response.headers["content-type"] ?? "");
  if (!contentType.toLowerCase().includes("csv") || !response.data) {
    console.error("Admin overview export returned a non-CSV response:", {
      contentType,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: 502,
      message: "The overview export service returned an invalid CSV file.",
    };
  }

  const disposition = response.headers["content-disposition"];
  return {
    ok: true,
    body: response.data,
    contentType,
    disposition: typeof disposition === "string" && disposition ? disposition : null,
  };
}

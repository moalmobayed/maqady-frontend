import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import {
  isAdminPaymentsPage,
  isAdminPaymentsSummary,
  type AdminPaymentApiResult,
  type AdminPaymentsPage,
  type AdminPaymentsSummary,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
const CSV_EXPORT_TIMEOUT_MS = 30_000;

/** The query parameters the payments list accepts, passed on as given. */
export const ADMIN_PAYMENT_LIST_PARAMS = [
  "page",
  "pageSize",
  "sort",
  "order",
  "kind",
  "method",
  "channel",
  "status",
  "theaterId",
  "dateFrom",
  "dateTo",
] as const;

/** The list's filters without the paging: what the CSV export takes. */
export const ADMIN_PAYMENT_EXPORT_PARAMS = ADMIN_PAYMENT_LIST_PARAMS.filter(
  (name) => !["page", "pageSize", "sort", "order"].includes(name),
);

export type AdminPaymentsCsvExportResult =
  | {
      ok: true;
      body: ArrayBuffer;
      contentType: string;
    }
  | { ok: false; status: number; message: string };

/** The API's own message from either error shape (`{ message }` or `{ error: { message } }`). */
function apiMessageOf(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null) return undefined;
  if ("message" in payload && typeof payload.message === "string") return payload.message;
  if (
    "error" in payload &&
    typeof payload.error === "object" &&
    payload.error !== null &&
    "message" in payload.error &&
    typeof payload.error.message === "string"
  ) {
    return payload.error.message;
  }
  return undefined;
}

async function getPaymentResource<T>(
  path: string,
  isValid: (value: unknown) => value is T,
  label: string,
  params?: URLSearchParams,
): Promise<AdminPaymentApiResult<T>> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  let response: BackendResponse<unknown>;
  try {
    response = await backendRequest<unknown>(path, {
      accessToken,
      params,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The payment service is not configured correctly.",
      };
    }
    console.error(`Admin payment ${label} request failed:`, error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the payment service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error(`Admin payment ${label} API returned an unsuccessful response:`, {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view payments."
          : response.status === 400
            ? (apiMessageOf(response.data) ?? "These payment filters are not valid.")
            : "The payment service couldn't load this data. Please try again.",
    };
  }

  const payload = response.data;
  if (typeof payload === "string") {
    console.error(`Admin payment ${label} API returned invalid JSON.`);
    return {
      ok: false,
      status: 502,
      message: "The payment service returned unreadable data.",
    };
  }

  if (!isValid(payload)) {
    console.error(`Admin payment ${label} response did not match its contract.`);
    return {
      ok: false,
      status: 502,
      message: "The payment service returned incomplete information.",
    };
  }

  return { ok: true, data: payload };
}

/** One page of payments; `params` are the list's page, sort and filter parameters. */
export async function getAdminPaymentsPage(
  params: URLSearchParams,
): Promise<AdminPaymentApiResult<AdminPaymentsPage>> {
  return getPaymentResource("admin/payments", isAdminPaymentsPage, "transactions", params);
}

export async function getAdminPaymentsSummary(): Promise<
  AdminPaymentApiResult<AdminPaymentsSummary>
> {
  return getPaymentResource(
    "admin/payments/summary",
    isAdminPaymentsSummary,
    "summary",
  );
}

/** The payments CSV for accounting; `params` are the list's filters (`dateFrom` / `dateTo` = period). */
export async function exportAdminPaymentsCsv(
  params: URLSearchParams,
): Promise<AdminPaymentsCsvExportResult> {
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
    response = await backendRequest<ArrayBuffer | null>("admin/exports/payments.csv", {
      accessToken,
      params,
      headers: { accept: "text/csv" },
      responseType: "arraybuffer",
      timeoutMs: CSV_EXPORT_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The payment export service is not configured correctly.",
      };
    }
    console.error("Admin payment CSV export request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the payment export service. Please try again.",
    };
  }

  if (!response.ok) {
    let apiMessage: string | undefined;
    try {
      apiMessage = response.data
        ? apiMessageOf(JSON.parse(new TextDecoder().decode(response.data)))
        : undefined;
    } catch (error) {
      console.error("Admin payment CSV export returned invalid error JSON:", error);
    }

    console.error("Admin payment CSV export failed:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        apiMessage ??
        (response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to export payments."
          : `The payment export failed (HTTP ${response.status}). Please try again.`),
    };
  }

  const contentType = response.headers["content-type"];
  if (typeof contentType !== "string" || !contentType.toLowerCase().includes("csv") || !response.data) {
    console.error("Admin payment export returned a non-CSV response:", {
      contentType,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: 502,
      message: "The payment export service returned an invalid CSV file.",
    };
  }

  return { ok: true, body: response.data, contentType };
}

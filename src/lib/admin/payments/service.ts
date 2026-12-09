import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  isAdminPaymentsPage,
  isAdminPaymentsSummary,
  type AdminPaymentApiResult,
  type AdminPaymentsPage,
  type AdminPaymentsSummary,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
const CSV_EXPORT_TIMEOUT_MS = 30_000;

export type AdminPaymentsCsvExportResult =
  | {
      ok: true;
      body: ReadableStream<Uint8Array>;
      contentType: string;
    }
  | { ok: false; status: number; message: string };

async function getPaymentResource<T>(
  endpoint: URL | null,
  isValid: (value: unknown) => value is T,
  label: string,
): Promise<AdminPaymentApiResult<T>> {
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
      message: "The payment service is not configured correctly.",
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
      requestId: response.headers.get("x-request-id"),
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view payments."
          : "The payment service couldn't load this data. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error(`Admin payment ${label} API returned invalid JSON:`, error);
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

export async function getAdminPaymentsPage(
  cursor?: string,
): Promise<AdminPaymentApiResult<AdminPaymentsPage>> {
  const endpoint = apiUrl("admin/payments");
  if (cursor && endpoint) endpoint.searchParams.set("cursor", cursor);

  return getPaymentResource(endpoint, isAdminPaymentsPage, "transactions");
}

export async function getAdminPaymentsSummary(): Promise<
  AdminPaymentApiResult<AdminPaymentsSummary>
> {
  return getPaymentResource(
    apiUrl("admin/payments/summary"),
    isAdminPaymentsSummary,
    "summary",
  );
}

export async function exportAdminPaymentsCsv(): Promise<AdminPaymentsCsvExportResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl("admin/exports/payments.csv");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The payment export service is not configured correctly.",
    };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        accept: "text/csv",
        authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(CSV_EXPORT_TIMEOUT_MS),
    });
  } catch (error) {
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
      const payload: unknown = await response.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        "message" in payload &&
        typeof payload.message === "string"
      ) {
        apiMessage = payload.message;
      }
    } catch (error) {
      console.error("Admin payment CSV export returned invalid error JSON:", error);
    }

    console.error("Admin payment CSV export failed:", {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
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

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("csv") || !response.body) {
    console.error("Admin payment export returned a non-CSV response:", {
      contentType,
      requestId: response.headers.get("x-request-id"),
    });
    return {
      ok: false,
      status: 502,
      message: "The payment export service returned an invalid CSV file.",
    };
  }

  return { ok: true, body: response.body, contentType };
}

import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  isAdminCustomer,
  isAdminCustomerDeletion,
  isAdminCustomerDetail,
  isAdminCustomersPage,
  isAdminCustomerPasswordResetRequest,
  type AdminCustomerApiResult,
  type AdminCustomerDeletion,
  type AdminCustomer,
  type AdminCustomerDetail,
  type AdminCustomersPage,
  type AdminCustomerUpdatePayload,
  type AdminCustomerPasswordResetRequest,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
const CSV_EXPORT_TIMEOUT_MS = 30_000;

export type AdminCustomerCsvExportResult =
  | { ok: true; body: ReadableStream<Uint8Array>; contentType: string }
  | { ok: false; status: number; message: string };

async function getAdminCustomerResource<T>(
  endpoint: URL | null,
  isValid: (value: unknown) => value is T,
  label: string,
  init?: RequestInit,
): Promise<AdminCustomerApiResult<T>> {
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
      message: "The customer service is not configured correctly.",
    };
  }

  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    headers.set("accept", "application/json");
    headers.set("authorization", `Bearer ${accessToken}`);
    response = await fetch(endpoint, {
      ...init,
      cache: "no-store",
      headers,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`Admin customer ${label} request failed:`, error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the customer service. Please try again.",
    };
  }

  if (!response.ok) {
    const isUpdate = label.startsWith("update");
    const isDelete = label.startsWith("delete");
    const isPasswordReset = label.startsWith("password reset");
    console.error(`Admin customer ${label} API returned an unsuccessful response:`, {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
    });
    let apiMessage: string | undefined;
    try {
      const errorPayload: unknown = await response.json();
      if (
        typeof errorPayload === "object" &&
        errorPayload !== null &&
        "message" in errorPayload &&
        typeof errorPayload.message === "string"
      ) {
        apiMessage = errorPayload.message;
      } else if (
        typeof errorPayload === "object" &&
        errorPayload !== null &&
        "error" in errorPayload &&
        typeof errorPayload.error === "object" &&
        errorPayload.error !== null &&
        "message" in errorPayload.error &&
        typeof errorPayload.error.message === "string"
      ) {
        apiMessage = errorPayload.error.message;
      }
    } catch (error) {
      console.error(`Admin customer ${label} API returned invalid error JSON:`, error);
    }

    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        apiMessage ??
        (response.status === 401 || response.status === 403
          ? `Your staff session is not authorized to ${isDelete ? "anonymise" : isPasswordReset ? "send password reset emails for" : isUpdate ? "manage" : "view"} customers.`
          : isDelete
            ? "The customer service couldn't anonymise this account. Please try again."
            : isPasswordReset
              ? "The customer service couldn't queue a password reset email. Please try again."
              : isUpdate
                ? "The customer service couldn't save these details. Please try again."
                : "The customer service couldn't load this data. Please try again."),
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error(`Admin customer ${label} API returned invalid JSON:`, error);
    return {
      ok: false,
      status: 502,
      message: "The customer service returned an unreadable response.",
    };
  }

  if (!isValid(payload)) {
    console.error(`Admin customer ${label} response did not match its contract.`);
    return {
      ok: false,
      status: 502,
      message: "The customer service returned incomplete information.",
    };
  }

  return { ok: true, data: payload };
}

export async function getAdminCustomers(
  cursor?: string,
): Promise<AdminCustomerApiResult<AdminCustomersPage>> {
  const endpoint = apiUrl("admin/customers");
  if (cursor && endpoint) endpoint.searchParams.set("cursor", cursor);

  return getAdminCustomerResource(
    endpoint,
    isAdminCustomersPage,
    "list",
  );
}

export async function getAdminCustomerById(
  id: number,
): Promise<AdminCustomerApiResult<AdminCustomerDetail>> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    return {
      ok: false,
      status: 400,
      message: "The customer ID is invalid.",
    };
  }

  return getAdminCustomerResource(
    apiUrl(`admin/customers/${id}`),
    isAdminCustomerDetail,
    `detail ${id}`,
  );
}

export async function updateAdminCustomer(
  id: number,
  payload: AdminCustomerUpdatePayload,
): Promise<AdminCustomerApiResult<AdminCustomer>> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    return {
      ok: false,
      status: 400,
      message: "The customer ID is invalid.",
    };
  }

  return getAdminCustomerResource(
    apiUrl(`admin/customers/${id}`),
    isAdminCustomer,
    `update ${id}`,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteAdminCustomer(
  id: number,
  idempotencyKey: string,
): Promise<AdminCustomerApiResult<AdminCustomerDeletion>> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    return {
      ok: false,
      status: 400,
      message: "The customer ID is invalid.",
    };
  }

  return getAdminCustomerResource(
    apiUrl(`admin/customers/${id}`),
    isAdminCustomerDeletion,
    `delete ${id}`,
    {
      method: "DELETE",
      headers: { "Idempotency-Key": idempotencyKey },
    },
  );
}

export async function requestAdminCustomerPasswordReset(
  id: number,
  idempotencyKey: string,
): Promise<AdminCustomerApiResult<AdminCustomerPasswordResetRequest>> {
  if (!Number.isSafeInteger(id) || id <= 0) {
    return {
      ok: false,
      status: 400,
      message: "The customer ID is invalid.",
    };
  }

  return getAdminCustomerResource(
    apiUrl(`admin/customers/${id}/password-reset-requests`),
    isAdminCustomerPasswordResetRequest,
    `password reset ${id}`,
    {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
    },
  );
}

export async function exportAdminCustomersCsv(): Promise<AdminCustomerCsvExportResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl("admin/exports/customers.csv");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The customer export service is not configured correctly.",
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
    console.error("Admin customer CSV export request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the customer export service. Please try again.",
    };
  }

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    console.error("Admin customer CSV export failed:", {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
    });
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to export customers."
          : `The customer export failed (HTTP ${response.status}). Please try again.`;
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("csv") || !response.body) {
    console.error("Admin customer export returned a non-CSV response:", {
      contentType,
      requestId: response.headers.get("x-request-id"),
    });
    return {
      ok: false,
      status: 502,
      message: "The customer export service returned an invalid CSV file.",
    };
  }

  return { ok: true, body: response.body, contentType };
}

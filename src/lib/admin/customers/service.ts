import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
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

/** The query parameters the customers list and its export accept, passed on as given. */
export const ADMIN_CUSTOMER_LIST_PARAMS = [
  "page",
  "pageSize",
  "sort",
  "order",
  "q",
  "status",
  "dateFrom",
  "dateTo",
] as const;

/** The list's filters without the paging: what the CSV export takes. */
export const ADMIN_CUSTOMER_EXPORT_PARAMS = ADMIN_CUSTOMER_LIST_PARAMS.filter(
  (name) => !["page", "pageSize", "sort", "order"].includes(name),
);

export type AdminCustomerCsvExportResult =
  | { ok: true; body: ArrayBuffer; contentType: string }
  | { ok: false; status: number; message: string };

type ResourceRequest = {
  method?: "GET" | "PATCH" | "POST" | "DELETE";
  data?: unknown;
  headers?: Record<string, string>;
  params?: URLSearchParams;
};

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

async function getAdminCustomerResource<T>(
  path: string,
  isValid: (value: unknown) => value is T,
  label: string,
  init: ResourceRequest = {},
): Promise<AdminCustomerApiResult<T>> {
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
      method: init.method ?? "GET",
      accessToken,
      params: init.params,
      data: init.data,
      headers: init.headers,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The customer service is not configured correctly.",
      };
    }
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
      requestId: response.headers["x-request-id"],
    });
    const apiMessage = apiMessageOf(response.data);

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

  const payload = response.data;
  if (typeof payload === "string") {
    console.error(`Admin customer ${label} API returned invalid JSON.`);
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

/** One page of customers; `params` are the list's page, sort and filter parameters. */
export async function getAdminCustomers(
  params: URLSearchParams,
): Promise<AdminCustomerApiResult<AdminCustomersPage>> {
  return getAdminCustomerResource("admin/customers", isAdminCustomersPage, "list", { params });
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
    `admin/customers/${id}`,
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
    `admin/customers/${id}`,
    isAdminCustomer,
    `update ${id}`,
    { method: "PATCH", data: payload },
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
    `admin/customers/${id}`,
    isAdminCustomerDeletion,
    `delete ${id}`,
    { method: "DELETE", headers: { "Idempotency-Key": idempotencyKey } },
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
    `admin/customers/${id}/password-reset-requests`,
    isAdminCustomerPasswordResetRequest,
    `password reset ${id}`,
    { method: "POST", headers: { "Idempotency-Key": idempotencyKey } },
  );
}

/** The customers CSV; `params` are the list's filters (`dateFrom` / `dateTo` = sign-up date). */
export async function exportAdminCustomersCsv(
  params: URLSearchParams,
): Promise<AdminCustomerCsvExportResult> {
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
    response = await backendRequest<ArrayBuffer | null>("admin/exports/customers.csv", {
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
        message: "The customer export service is not configured correctly.",
      };
    }
    console.error("Admin customer CSV export request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the customer export service. Please try again.",
    };
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = response.data ? JSON.parse(new TextDecoder().decode(response.data)) : null;
    } catch {
      payload = null;
    }

    console.error("Admin customer CSV export failed:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        apiMessageOf(payload) ??
        (response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to export customers."
          : `The customer export failed (HTTP ${response.status}). Please try again.`),
    };
  }

  const contentType = response.headers["content-type"];
  if (typeof contentType !== "string" || !contentType.toLowerCase().includes("csv") || !response.data) {
    console.error("Admin customer export returned a non-CSV response:", {
      contentType,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: 502,
      message: "The customer export service returned an invalid CSV file.",
    };
  }

  return { ok: true, body: response.data, contentType };
}

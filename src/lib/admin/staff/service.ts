import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  isAdminStaff,
  isAdminStaffInvitation,
  isAdminStaffPage,
  type AdminStaff,
  type AdminStaffApiResult,
  type AdminStaffCreatePayload,
  type AdminStaffInvitation,
  type AdminStaffPage,
  type AdminStaffUpdatePayload,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getErrorText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= 300 ? text : null;
}

function getValidationErrorMessage(value: unknown): string | null {
  if (Array.isArray(value)) {
    const messages = value
      .slice(0, 3)
      .map((item) => {
        if (typeof item === "string") return getErrorText(item);
        if (!isRecord(item)) return null;

        const message =
          getErrorText(item.message) ??
          getErrorText(item.msg) ??
          getErrorText(item.error);
        if (!message) return null;

        const path = Array.isArray(item.path)
          ? item.path.filter((part): part is string => typeof part === "string")
          : [];
        const field = getErrorText(item.field) ?? path.join(".");
        return field ? `${field}: ${message}` : message;
      })
      .filter((message): message is string => message !== null);
    return messages.length ? messages.join("; ").slice(0, 300) : null;
  }

  if (isRecord(value)) {
    const messages = Object.entries(value)
      .slice(0, 3)
      .flatMap(([field, detail]) => {
        const message =
          getErrorText(detail) ??
          (Array.isArray(detail)
            ? detail.map(getErrorText).find(Boolean) ?? null
            : null);
        return message ? [`${field}: ${message}`] : [];
      });
    return messages.length ? messages.join("; ").slice(0, 300) : null;
  }

  return null;
}

function getApiErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload)) return null;

  for (const key of ["errors", "details", "issues"]) {
    const message = getValidationErrorMessage(payload[key]);
    if (message) return message;
  }

  for (const key of ["message", "error", "detail"]) {
    const message = getErrorText(payload[key]);
    if (message) return message;

    if (isRecord(payload[key])) {
      for (const nestedKey of ["message", "error", "detail", "code"]) {
        const nestedMessage = getErrorText(payload[key][nestedKey]);
        if (nestedMessage) return nestedMessage;
      }
    }
  }

  return null;
}

function getRequestFailureMessage(status: number): string {
  if (status === 400) {
    return "The staff service rejected this request (HTTP 400) without a specific reason.";
  }
  if (status === 409) {
    return "A staff account with this email may already exist. Check the email or edit the existing staff member.";
  }
  if (status >= 500) {
    return `The staff service returned an error (HTTP ${status}). Please try again later.`;
  }

  return `The staff service couldn't complete this request (HTTP ${status}).`;
}

async function requestAdminStaff<T>(
  endpoint: URL | null,
  label: string,
  isValid: (value: unknown) => value is T,
  init?: RequestInit,
): Promise<AdminStaffApiResult<T>> {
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
      message: "The staff service is not configured correctly.",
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
    console.error(`Admin staff ${label} request failed:`, error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the staff service. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error(`Admin staff ${label} API returned invalid JSON:`, error);
    return {
      ok: false,
      status: 502,
      message: "The staff service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error(`Admin staff ${label} API returned an unsuccessful response:`, {
      status: response.status,
      requestId: response.headers.get("x-request-id"),
    });
    const message =
      getApiErrorMessage(payload) ??
      (response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to manage staff."
        : getRequestFailureMessage(response.status));
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  if (!isValid(payload)) {
    console.error(`Admin staff ${label} response did not match its contract.`);
    return {
      ok: false,
      status: 502,
      message: "The staff service returned incomplete information.",
    };
  }

  return { ok: true, data: payload };
}

export async function getAdminStaffPage(
  cursor?: string,
): Promise<AdminStaffApiResult<AdminStaffPage>> {
  const endpoint = apiUrl("admin/staff");
  if (cursor && endpoint) endpoint.searchParams.set("cursor", cursor);

  return requestAdminStaff(
    endpoint,
    "list",
    isAdminStaffPage,
  );
}

export async function createAdminStaff(
  payload: AdminStaffCreatePayload,
  idempotencyKey: string,
): Promise<AdminStaffApiResult<AdminStaff>> {
  return requestAdminStaff(
    apiUrl("admin/staff"),
    "creation",
    isAdminStaff,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "idempotency-key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    },
  );
}

export async function updateAdminStaff(
  id: number,
  payload: AdminStaffUpdatePayload,
): Promise<AdminStaffApiResult<AdminStaff>> {
  return requestAdminStaff(
    apiUrl(`admin/staff/${id}`),
    `update ${id}`,
    isAdminStaff,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

export async function resendAdminStaffInvitation(
  id: number,
): Promise<AdminStaffApiResult<AdminStaffInvitation>> {
  return requestAdminStaff(
    apiUrl(`admin/staff/${id}/invitations`),
    `invitation ${id}`,
    isAdminStaffInvitation,
    { method: "POST" },
  );
}

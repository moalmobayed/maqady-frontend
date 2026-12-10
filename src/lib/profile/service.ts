import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import { isAuthCustomer, type AuthCustomer } from "@/lib/auth/types";

const REQUEST_TIMEOUT_MS = 15_000;

export type ProfileResult =
  | { ok: true; customer: AuthCustomer }
  | {
      ok: false;
      kind: "unauthenticated" | "unavailable";
      message: string;
    };

export type ProfileUpdateInput = { fullName: string; phone: string | null };
export type PasswordUpdateInput = {
  currentPassword: string;
  newPassword: string;
};

type ProfileMutationError = {
  ok: false;
  status: number;
  message: string;
};

type ProfileApiResponse =
  | { ok: true; response: BackendResponse }
  | ProfileMutationError;

type ProfileOperation = "update" | "password";

function getProfileErrorMessage(
  operation: ProfileOperation,
  status: number,
): string {
  if (status === 401) {
    return operation === "password"
      ? "We couldn't verify the current password or your session. Check your password and try again."
      : "Your session has expired. Please sign in again.";
  }
  if (status === 403) {
    return "This account isn't allowed to make that change.";
  }
  if (status === 400 || status === 422) {
    return operation === "password"
      ? "Check your current password and new password, then try again."
      : "Check your full name and phone number, then try again.";
  }
  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (status >= 500) {
    return "The account service is temporarily unavailable.";
  }
  return operation === "password"
    ? "We couldn't change your password. Please try again."
    : "We couldn't update your profile. Please try again.";
}

async function requestProfileApi(
  operation: ProfileOperation,
  path: string,
  method: "PATCH" | "PUT",
  body: ProfileUpdateInput | PasswordUpdateInput,
): Promise<ProfileApiResponse> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your session has expired. Please sign in again.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(path, {
      method,
      accessToken,
      data: body,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The account service is not configured correctly.",
      };
    }
    console.error("Profile mutation request failed:", { operation, error });
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the account service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Profile mutation API returned an unsuccessful response:", {
      operation,
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message: getProfileErrorMessage(operation, response.status),
    };
  }

  return { ok: true, response };
}

export async function updateCurrentProfile(
  input: ProfileUpdateInput,
): Promise<
  | { ok: true; customer: AuthCustomer }
  | ProfileMutationError
> {
  const result = await requestProfileApi("update", "me", "PATCH", input);
  if (!result.ok) return result;

  const payload = result.response.data;
  if (typeof payload === "string") {
    console.error("Profile update API returned invalid JSON.");
    return {
      ok: false,
      status: 502,
      message: "The account service returned an unexpected response.",
    };
  }

  if (!isAuthCustomer(payload)) {
    console.error("Profile update API response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The account service returned incomplete profile information.",
    };
  }

  return { ok: true, customer: payload };
}

export async function updateCurrentPassword(
  input: PasswordUpdateInput,
): Promise<{ ok: true } | ProfileMutationError> {
  const result = await requestProfileApi(
    "password",
    "me/password",
    "PUT",
    input,
  );
  return result.ok
    ? { ok: true }
    : result;
}

export async function getCurrentProfile(): Promise<ProfileResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      kind: "unauthenticated",
      message: "Sign in to view your profile.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest("me", {
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        kind: "unavailable",
        message: "The profile service is not configured correctly.",
      };
    }
    console.error("Profile API request failed:", error);
    return {
      ok: false,
      kind: "unavailable",
      message: "We couldn't reach the profile service. Please try again.",
    };
  }

  if (response.status === 401) {
    return {
      ok: false,
      kind: "unauthenticated",
      message: "Your session has expired. Sign in again to view your profile.",
    };
  }

  if (!response.ok) {
    console.error("Profile API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return {
      ok: false,
      kind: "unavailable",
      message: "We couldn't load your profile. Please try again.",
    };
  }

  const payload = response.data;
  if (typeof payload === "string") {
    console.error("Profile API returned invalid JSON.");
    return {
      ok: false,
      kind: "unavailable",
      message: "The profile service returned an unexpected response.",
    };
  }

  if (!isAuthCustomer(payload)) {
    console.error("Profile API response did not match its contract.");
    return {
      ok: false,
      kind: "unavailable",
      message: "The profile service returned incomplete profile information.",
    };
  }

  return { ok: true, customer: payload };
}

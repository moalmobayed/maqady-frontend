import "server-only";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import { toAuthSession, type AuthSession } from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
type AuthOperation = "registration" | "session";
type SignInInput = { email: string; password: string; rememberMe: boolean };
type RegistrationInput = { email: string; password: string; fullName: string };

export type AuthServiceResult =
  | { ok: true; session: AuthSession }
  | { ok: false; status: number; message: string };

function getPath(operation: AuthOperation): string {
  return operation === "registration" ? "auth/registrations" : "auth/sessions";
}

function getUpstreamError(
  operation: AuthOperation,
  status: number,
): { status: number; message: string } {
  if (status === 401 && operation === "session") {
    return { status: 401, message: "The email or password is incorrect." };
  }
  if (status === 403 && operation === "session") {
    return {
      status: 403,
      message: "This account can't sign in right now. Please contact the cinema.",
    };
  }
  if (status === 409 && operation === "registration") {
    return {
      status: 409,
      message: "An account with this email already exists.",
    };
  }
  if (status === 400 || status === 422) {
    return {
      status,
      message: "Please check your information and try again.",
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: "Too many attempts. Please wait a moment and try again.",
    };
  }
  if (status >= 500) {
    return {
      status: 502,
      message: "The authentication service is temporarily unavailable.",
    };
  }

  return {
    status: status >= 400 && status < 500 ? status : 502,
    message:
      operation === "session"
        ? "We couldn't sign you in. Please try again."
        : "We couldn't create your account. Please try again.",
  };
}

export async function requestAuthSession(
  operation: AuthOperation,
  input: SignInInput | RegistrationInput,
): Promise<AuthServiceResult> {
  let response: BackendResponse;
  try {
    response = await backendRequest(getPath(operation), {
      method: "POST",
      data: input,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The authentication service is not configured correctly.",
      };
    }
    console.error("Authentication API request failed:", {
      operation,
      error,
    });
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the authentication service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Authentication API returned an unsuccessful response:", {
      operation,
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return {
      ok: false,
      ...getUpstreamError(operation, response.status),
    };
  }

  const payload = response.data;
  const session = toAuthSession(payload);
  if (
    !session ||
    Date.parse(session.accessTokenExpiresAt) <= Date.now() ||
    Date.parse(session.refreshTokenExpiresAt) <= Date.now()
  ) {
    console.error("Authentication API response did not match its contract.", {
      operation,
    });
    return {
      ok: false,
      status: 502,
      message: "The authentication service returned an unexpected response.",
    };
  }

  return { ok: true, session };
}

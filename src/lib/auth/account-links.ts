import "server-only";
import { authJson } from "@/lib/auth/http";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";

/**
 * The emailed-link flows: forgot password, reset password, verify email, resend verification and
 * the staff "Set your password" page. Each answers the browser in the API's own error shape
 * (`{ error: { code, message, details } }`), so the pages can tell an expired link (`INVALID_TOKEN`)
 * from a rate limit (`RATE_LIMITED`, with `details.retryAfterSeconds`).
 */

const REQUEST_TIMEOUT_MS = 15_000;

/** What the emailed links carry: 43 base64url characters. Anything else is a broken link. */
const LINK_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** The password rule the API applies whenever a password is set: 8 to 128 characters with a digit. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export function isAllowedPassword(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN_LENGTH &&
    password.length <= PASSWORD_MAX_LENGTH &&
    /[0-9]/.test(password)
  );
}

export function isLinkToken(value: unknown): value is string {
  return typeof value === "string" && LINK_TOKEN.test(value);
}

type ErrorCode =
  | "INVALID_TOKEN"
  | "RATE_LIMITED"
  | "VALIDATION_FAILED"
  | "ACCOUNT_BLOCKED"
  | "ACCOUNT_DEACTIVATED"
  | "UNAUTHENTICATED"
  | "UNAVAILABLE";

const MESSAGES: Record<ErrorCode, string> = {
  INVALID_TOKEN: "This link is invalid, has expired or was already used.",
  RATE_LIMITED: "Too many requests. Please wait a little and try again.",
  VALIDATION_FAILED: "Use 8 to 128 characters, including at least one number.",
  ACCOUNT_BLOCKED: "This account can’t be changed right now. Please contact the cinema.",
  ACCOUNT_DEACTIVATED: "This staff account was deactivated. Ask an admin to restore it.",
  UNAUTHENTICATED: "Your session has expired. Please sign in again.",
  UNAVAILABLE: "We couldn’t reach the account service. Please try again.",
};

export function linkError(code: ErrorCode, status: number, retryAfterSeconds?: number): Response {
  return authJson(
    {
      error: {
        code,
        message: MESSAGES[code],
        details: retryAfterSeconds ? { retryAfterSeconds } : null,
      },
    },
    status,
  );
}

function retryAfterOf(response: BackendResponse): number {
  const raw = Number(response.headers["retry-after"]);
  return Number.isFinite(raw) && raw > 0 ? Math.ceil(raw) : 60;
}

function codeOf(response: BackendResponse): string | null {
  const payload = response.data;
  if (typeof payload !== "object" || payload === null || !("error" in payload)) return null;
  const error = (payload as { error: unknown }).error;
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
    ? error.code
    : null;
}

type CallResult = { ok: true; response: BackendResponse } | { ok: false; response: Response };

async function post(path: string, data: unknown, accessToken?: string): Promise<CallResult> {
  try {
    const response = await backendRequest(path, {
      method: "POST",
      data,
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
    return { ok: true, response };
  } catch (error) {
    if (!(error instanceof BackendUnreachableError && error.reason === "not_configured")) {
      console.error("Account link API request failed:", { path });
    }
    return { ok: false, response: linkError("UNAVAILABLE", 502) };
  }
}

/** Maps an unsuccessful API answer onto the codes the pages know. */
function refusal(path: string, response: BackendResponse): Response {
  const code = codeOf(response);
  if (response.status === 429 || code === "RATE_LIMITED") {
    return linkError("RATE_LIMITED", 429, retryAfterOf(response));
  }
  if (code === "INVALID_TOKEN") return linkError("INVALID_TOKEN", 400);
  if (code === "VALIDATION_FAILED") return linkError("VALIDATION_FAILED", 400);
  if (code === "ACCOUNT_BLOCKED") return linkError("ACCOUNT_BLOCKED", 403);
  if (code === "ACCOUNT_DEACTIVATED") return linkError("ACCOUNT_DEACTIVATED", 403);
  if (response.status === 401) return linkError("UNAUTHENTICATED", 401);
  console.error("Account link API returned an unsuccessful response:", {
    path,
    status: response.status,
    requestId: response.headers["x-request-id"] ?? null,
  });
  return linkError("UNAVAILABLE", 502);
}

/** Posts to one link route and answers `204` on success, or the mapped refusal. */
export async function forwardLinkRequest(
  path: string,
  data: unknown,
  accessToken?: string,
): Promise<Response> {
  const result = await post(path, data, accessToken);
  if (!result.ok) return result.response;
  if (result.response.ok) return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  return refusal(path, result.response);
}

/**
 * "Forgot password" for the one sign-in form. Customers and staff reset through different API
 * routes and a visitor doesn't say which they are, so ask both: each answers `202` whether or not
 * the email has an account there, and only a real account gets an email. The page shows the same
 * neutral result either way; it only reports the rate limit when both routes refused with it.
 */
export async function requestPasswordResets(email: string): Promise<Response> {
  const [customer, staff] = await Promise.all([
    post("auth/password-reset-requests", { email }),
    post("admin/auth/password-reset-requests", { email }),
  ]);
  const answers = [customer, staff];
  if (answers.some((answer) => answer.ok && answer.response.ok)) {
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  const limited = answers.filter(
    (answer): answer is Extract<CallResult, { ok: true }> => answer.ok && answer.response.status === 429,
  );
  if (limited.length > 0) {
    return linkError("RATE_LIMITED", 429, Math.min(...limited.map((answer) => retryAfterOf(answer.response))));
  }
  const reached = answers.find((answer): answer is Extract<CallResult, { ok: true }> => answer.ok);
  if (reached && codeOf(reached.response) === "VALIDATION_FAILED") {
    return authJson({ error: { code: "VALIDATION_FAILED", message: "Enter a valid email address.", details: null } }, 400);
  }
  return reached ? refusal("auth/password-reset-requests", reached.response) : linkError("UNAVAILABLE", 502);
}

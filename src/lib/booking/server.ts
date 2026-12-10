import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, ACCOUNT_KIND_COOKIE } from "@/lib/auth/session-tokens";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";

/**
 * A guest hold's private code (`<reference>.<code>`), kept in an httpOnly browser-session cookie
 * so page scripts never see it. The API wants it as `X-Hold-Token` to read, release or claim the
 * guest hold, and to release it when the same browser picks seats again.
 */
export const HOLD_CODE_COOKIE = "maqady_hold_code";

const REFERENCE = /^MQ-[2-9A-HJKMNP-Z]{6}$/;
const HOLD_CODE = /^[A-Za-z0-9_-]{43}$/;
const REQUEST_TIMEOUT_MS = 20_000;

type Method = "GET" | "POST" | "DELETE";

export function isBookingReference(value: string): boolean {
  return REFERENCE.test(value);
}

export function isShowtimeId(value: string): boolean {
  return /^[1-9]\d{0,15}$/.test(value) && Number.isSafeInteger(Number(value));
}

function json(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export function notFound(): Response {
  return json({ error: { code: "NOT_FOUND", message: "This booking could not be found." } }, 404);
}

/** Writes from another site are refused, as the auth routes do. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}

export function crossSiteRefusal(): Response {
  return json({ message: "This request could not be verified. Please try again." }, 403);
}

/** The guest hold this browser made, when the cookie names `reference` (or any, with null). */
export async function storedHoldCode(reference: string | null): Promise<string | null> {
  const raw = (await cookies()).get(HOLD_CODE_COOKIE)?.value ?? "";
  const dot = raw.indexOf(".");
  if (dot < 0) return null;
  const ref = raw.slice(0, dot);
  const code = raw.slice(dot + 1);
  if (!REFERENCE.test(ref) || !HOLD_CODE.test(code)) return null;
  return reference === null || reference === ref ? code : null;
}

export async function rememberHoldCode(reference: string, code: string): Promise<void> {
  (await cookies()).set(HOLD_CODE_COOKIE, `${reference}.${code}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export async function forgetHoldCode(): Promise<void> {
  (await cookies()).set(HOLD_CODE_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** The signed-in customer's access token; a staff session books as a guest. */
export async function customerAccessToken(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!token) return null;
  return jar.get(ACCOUNT_KIND_COOKIE)?.value === "staff" ? null : token;
}

/**
 * Calls the Maqady API for the booking flow and answers with its response unchanged (status,
 * JSON error shape, file bodies). Only an unreachable API becomes a 502/500 of our own.
 */
export async function callBookingApi(
  path: string,
  {
    method = "GET",
    accessToken = null,
    holdCode = null,
    idempotencyKey = null,
    data,
  }: {
    method?: Method;
    accessToken?: string | null;
    holdCode?: string | null;
    idempotencyKey?: string | null;
    data?: unknown;
  } = {},
): Promise<{ ok: true; response: BackendResponse<ArrayBuffer | null> } | { ok: false; response: Response }> {
  const headers: Record<string, string> = {};
  if (holdCode) headers["x-hold-token"] = holdCode;
  if (idempotencyKey) headers["idempotency-key"] = idempotencyKey;

  try {
    const response = await backendRequest<ArrayBuffer | null>(path, {
      method,
      accessToken,
      data,
      headers,
      responseType: "arraybuffer",
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
    return { ok: true, response };
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return { ok: false, response: json({ message: "The booking service is not configured." }, 500) };
    }
    console.error("Booking API request failed:", { path, method });
    return {
      ok: false,
      response: json({ message: "We couldn't reach the booking service. Please try again." }, 502),
    };
  }
}

/** Decodes a JSON body the API answered with; null when it is not JSON. */
export function parseJson(body: ArrayBuffer | null): unknown {
  if (!body || body.byteLength === 0) return null;
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    return null;
  }
}

/** Passes the API's answer on as it is, without letting any shared cache keep it. */
export function passThrough(response: BackendResponse<ArrayBuffer | null>): Response {
  if (response.status === 204) return new Response(null, { status: 204 });
  const contentType = response.headers["content-type"];
  const headers: Record<string, string> = {
    "cache-control": "no-store",
    "content-type": typeof contentType === "string" && contentType ? contentType : "application/json",
    "x-content-type-options": "nosniff",
  };
  const disposition = response.headers["content-disposition"];
  if (typeof disposition === "string" && disposition) headers["content-disposition"] = disposition;
  return new Response(response.data, { status: response.status, headers });
}

/** A fresh key from the browser, or a refusal: every booking write must be idempotent. */
export function idempotencyKeyOf(request: Request): string | null {
  const key = request.headers.get("idempotency-key");
  return key && /^[A-Za-z0-9_-]{8,128}$/.test(key) ? key : null;
}

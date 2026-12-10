import axios, { AxiosError, type AxiosInstance } from "axios";

/** An API refusal, carrying the API's error code and details when it sent them. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null = null,
    readonly details: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads the message out of either error shape the app sees: the API's
 * `{ error: { code, message, details } }` or a Next route's `{ message }`.
 */
export function apiErrorFrom(status: number, payload: unknown, fallback = "Something went wrong. Please try again."): ApiError {
  const error = isRecord(payload) && isRecord(payload.error) ? payload.error : null;
  const message =
    (error && typeof error.message === "string" && error.message) ||
    (isRecord(payload) && typeof payload.message === "string" && payload.message) ||
    fallback;
  return new ApiError(
    message,
    status,
    error && typeof error.code === "string" ? error.code : null,
    error && isRecord(error.details) ? error.details : null,
  );
}

/** Turns anything axios throws into an ApiError, so callers handle one error type. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AxiosError) {
    if (error.response) return apiErrorFrom(error.response.status, error.response.data);
    if (error.code === AxiosError.ECONNABORTED || error.code === "ETIMEDOUT") {
      return new ApiError("The request took too long. Please try again.", 504);
    }
    return new ApiError("We couldn't reach the service. Check your connection and try again.", 0);
  }
  return new ApiError(error instanceof Error ? error.message : "Something went wrong. Please try again.", 0);
}

function withErrors(instance: AxiosInstance): AxiosInstance {
  instance.interceptors.response.use(undefined, async (error: unknown) => {
    // A failed blob download carries its JSON error as a Blob: read it so the message survives.
    if (error instanceof AxiosError && error.response?.data instanceof Blob) {
      const text = await error.response.data.text().catch(() => "");
      let payload: unknown = null;
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
      throw apiErrorFrom(error.response.status, payload);
    }
    throw toApiError(error);
  });
  return instance;
}

/** Same-origin calls to this app's own route handlers (`/api/...`). */
export const http = withErrors(
  axios.create({ headers: { accept: "application/json" }, withCredentials: true }),
);

/**
 * The admin API through the session proxy (`/api/admin/backend/...`), which adds the staff
 * token. Every POST carries a fresh `Idempotency-Key`.
 */
export const adminHttp = withErrors(
  axios.create({ baseURL: "/api/admin/backend", headers: { accept: "application/json" }, withCredentials: true }),
);
adminHttp.interceptors.request.use((config) => {
  if (config.method?.toUpperCase() === "POST" && !config.headers.has("idempotency-key")) {
    config.headers.set("idempotency-key", crypto.randomUUID());
  }
  return config;
});

/** The file name in a `Content-Disposition` header, if it names one. */
export function fileNameFrom(disposition: unknown, fallback: string): string {
  if (typeof disposition !== "string") return fallback;
  return /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1] ?? fallback;
}

/** Saves a downloaded blob as a file in the browser. */
export function saveBlob(blob: Blob, fileName: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

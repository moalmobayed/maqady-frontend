import "server-only";
import axios, { AxiosError, type AxiosRequestConfig, type RawAxiosResponseHeaders, type AxiosResponseHeaders } from "axios";
import { apiUrl } from "@/lib/auth/session-tokens";

const DEFAULT_TIMEOUT_MS = 15_000;

/** The Maqady API could not be reached at all (down, timed out, or not configured). */
export class BackendUnreachableError extends Error {
  constructor(
    message: string,
    readonly reason: "not_configured" | "timeout" | "network",
  ) {
    super(message);
    this.name = "BackendUnreachableError";
  }
}

export type BackendResponse<T = unknown> = {
  /** True for a 2xx answer. */
  ok: boolean;
  status: number;
  /** The parsed JSON body (or Blob/ArrayBuffer/text for those response types); null when empty. */
  data: T;
  headers: RawAxiosResponseHeaders | AxiosResponseHeaders;
};

/**
 * Server-side call to the Maqady API with axios. Every HTTP status resolves (check `ok` /
 * `status` as before); only an unreachable API throws BackendUnreachableError.
 * `path` is relative to the API base, e.g. "admin/staff" or "me".
 */
export async function backendRequest<T = unknown>(
  path: string,
  {
    method = "GET",
    accessToken,
    params,
    data,
    headers = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
    responseType = "json",
    signal,
  }: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    accessToken?: string | null;
    params?: Record<string, string | number | boolean | null | undefined> | URLSearchParams;
    data?: unknown;
    headers?: Record<string, string>;
    timeoutMs?: number;
    responseType?: AxiosRequestConfig["responseType"];
    signal?: AbortSignal;
  } = {},
): Promise<BackendResponse<T>> {
  const endpoint = apiUrl(path);
  if (!endpoint) throw new BackendUnreachableError("The Maqady API base URL is not configured.", "not_configured");

  const cleanParams =
    params instanceof URLSearchParams
      ? params
      : params
        ? Object.fromEntries(Object.entries(params).filter(([, value]) => value !== null && value !== undefined && value !== ""))
        : undefined;

  try {
    const response = await axios.request<T>({
      url: endpoint.toString(),
      method,
      params: cleanParams,
      data,
      responseType,
      timeout: timeoutMs,
      signal,
      validateStatus: () => true,
      headers: {
        accept: "application/json",
        ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
        ...(data !== undefined && !(data instanceof FormData) ? { "content-type": "application/json" } : {}),
        ...headers,
      },
    });
    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      data: (response.data === "" ? null : response.data) as T,
      headers: response.headers,
    };
  } catch (error) {
    if (error instanceof AxiosError && (error.code === AxiosError.ECONNABORTED || error.code === "ETIMEDOUT")) {
      throw new BackendUnreachableError("The Maqady API took too long to answer.", "timeout");
    }
    throw new BackendUnreachableError(
      error instanceof Error ? error.message : "The Maqady API could not be reached.",
      "network",
    );
  }
}

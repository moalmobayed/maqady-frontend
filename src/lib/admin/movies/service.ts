import "server-only";
import { cookies } from "next/headers";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  mapAdminMovieDetails,
  mapAdminMoviesPage,
  normalizeAdminMovieSlug,
} from "./data";
import { createBlankAdminMovie } from "./initial-state";
import type {
  AdminMovieCreatePayload,
  AdminMovieCreateResult,
  AdminMovieEditorState,
  AdminMoviesPage,
  AdminMovieVideoCreatePayload,
  AdminMoviePhotoKind,
  AdminMovieStatus,
  AdminMovieUpdatePayload,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

/** The parsed JSON body; throws when it is empty or not JSON, as `Response.json()` did. */
function jsonBody(response: BackendResponse): unknown {
  if (response.data === null || typeof response.data === "string") {
    throw new Error("The response body is not JSON.");
  }
  return response.data;
}

export type AdminMoviesResult =
  | { ok: true; data: AdminMoviesPage }
  | { ok: false; status: number; message: string };

export type AdminMovieResult =
  | { ok: true; movie: AdminMovieEditorState }
  | { ok: false; status: number; message: string };

/**
 * One page of the admin movie list. With `pageQuery` it asks in page mode (`page`,
 * `pageSize`, `sort`, `order`, plus `q` and `status`); otherwise it follows `cursor`.
 */
export async function getAdminMovies(
  cursor?: string,
  pageQuery?: Record<string, string>,
): Promise<AdminMoviesResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest("admin/movies", {
      accessToken,
      params: pageQuery ?? (cursor ? { cursor } : undefined),
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The movies service is not configured correctly.",
      };
    }
    console.error("Admin movies request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin movies API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const apiMessage = backendErrorMessage(response.data);
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view movies."
          : response.status === 400 && apiMessage
            ? apiMessage
            : "The movies service couldn't load this page. Please try again.",
    };
  }

  if (response.data === null || typeof response.data !== "object") {
    console.error("Admin movies API returned an unreadable response.");
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  try {
    return { ok: true, data: mapAdminMoviesPage(response.data) };
  } catch (error) {
    console.error("Admin movies API response did not match its contract:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned incomplete information.",
    };
  }
}

/** The message in the API's `{ error: { message } }` envelope, or a flat `{ message }`. */
function backendErrorMessage(body: unknown): string | undefined {
  const record = isRecord(body) ? body : null;
  const error = record && isRecord(record.error) ? record.error : record;
  return error && typeof error.message === "string" ? error.message : undefined;
}

export type AdminMovieArchiveServiceResult =
  | { ok: true; data: unknown }
  | {
      ok: false;
      status: number;
      message: string;
      code?: string;
      missingIds?: number[];
    };

function isPositiveIdArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every(
      (id) =>
        typeof id === "number" &&
        Number.isSafeInteger(id) &&
        id > 0,
    )
  );
}

export async function archiveAdminMovies(
  movieIds: number[],
): Promise<AdminMovieArchiveServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest("admin/movies", {
      method: "PATCH",
      accessToken,
      data: { movieIds, status: "archived" },
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The movies service is not configured correctly.",
      };
    }
    console.error("Admin movie archive request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  const responseBody = response.data;
  if (responseBody === null || typeof responseBody !== "object") {
    console.error("Admin movie archive API returned an unreadable response.");
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie archive API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const body = isRecord(responseBody) ? responseBody : null;
    const apiError = body && isRecord(body.error) ? body.error : body;
    const code =
      apiError && typeof apiError.code === "string" ? apiError.code : undefined;
    const details =
      apiError && isRecord(apiError.details) ? apiError.details : undefined;
    let missingIds: number[] | undefined;
    if (code === "NOT_FOUND" && details?.missingIds !== undefined) {
      if (isPositiveIdArray(details.missingIds)) {
        missingIds = details.missingIds;
      } else {
        console.error("Admin movie archive API returned invalid missing IDs.");
      }
    }

    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        apiError && typeof apiError.message === "string"
          ? apiError.message
          : response.status === 401 || response.status === 403
            ? "Your staff session is not authorized to archive movies."
            : "The movies service couldn't archive the selected movies.",
      ...(code ? { code } : {}),
      ...(missingIds ? { missingIds } : {}),
    };
  }

  return { ok: true, data: responseBody };
}

export type AdminMovieDeleteServiceResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export async function deleteAdminMovie(
  movieId: number,
): Promise<AdminMovieDeleteServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(`admin/movies/${movieId}`, {
      method: "DELETE",
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The movies service is not configured correctly.",
      };
    }
    console.error("Admin movie delete request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie delete API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      backendErrorMessage(response.data) ??
      (response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to delete movies."
        : response.status === 404
          ? "This movie could not be found."
          : "The movies service couldn't delete this movie. Please try again.");
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true };
}

export async function getAdminMovieDetails(
  movieId: string,
  expectedSlug?: string,
): Promise<AdminMovieResult> {
  const numericId = Number(movieId);
  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericId)
  ) {
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an invalid movie ID.",
    };
  }

  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${numericId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie details request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie details API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 404
          ? "This movie could not be found."
          : response.status === 401 || response.status === 403
            ? "Your staff session is not authorized to view movie details."
            : "The movies service couldn't load this movie. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = jsonBody(response);
  } catch (error) {
    console.error("Admin movie details API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  try {
    return {
      ok: true,
      movie: mapAdminMovieDetails(payload, numericId, expectedSlug),
    };
  } catch (error) {
    console.error("Admin movie details API response did not match its contract:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned incomplete movie details.",
    };
  }
}

export async function getAdminMovieBySlug(
  slug: string,
): Promise<AdminMovieResult> {
  if (slug === "new") {
    return { ok: true, movie: createBlankAdminMovie() };
  }
  if (!slug.trim()) {
    return {
      ok: false,
      status: 404,
      message: "This movie could not be found.",
    };
  }

  const visitedCursors = new Set<string>();
  let cursor: string | undefined;

  while (true) {
    const result = await getAdminMovies(cursor);
    if (!result.ok) {
      return result;
    }

    const item = result.data.items.find(
      (movie) =>
        normalizeAdminMovieSlug(movie.publicSlug) ===
        normalizeAdminMovieSlug(slug),
    );
    if (item) {
      return getAdminMovieDetails(item.id, slug);
    }

    const nextCursor = result.data.nextCursor;
    if (!nextCursor) {
      return {
        ok: false,
        status: 404,
        message: "This movie could not be found.",
      };
    }
    if (visitedCursors.has(nextCursor)) {
      console.error("Admin movies API repeated a pagination cursor.");
      return {
        ok: false,
        status: 502,
        message: "The movies service returned invalid pagination data.",
      };
    }
    visitedCursors.add(nextCursor);
    cursor = nextCursor;
  }
}

export type AdminMovieCreateServiceResult =
  | { ok: true; movie: AdminMovieCreateResult }
  | { ok: false; status: number; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMovieStatus(value: unknown): value is AdminMovieStatus {
  return (
    value === "draft" ||
    value === "coming_soon" ||
    value === "now_showing" ||
    value === "archived"
  );
}

export async function createAdminMovie(
  payload: AdminMovieCreatePayload,
  idempotencyKey: string,
): Promise<AdminMovieCreateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl("admin/movies");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "POST",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie creation request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin movie creation API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie creation API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to create movies."
          : "The movies service couldn't create this movie. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  if (
    !isRecord(responseBody) ||
    typeof responseBody.id !== "number" ||
    !Number.isSafeInteger(responseBody.id) ||
    responseBody.id <= 0 ||
    typeof responseBody.slug !== "string" ||
    !responseBody.slug.trim() ||
    typeof responseBody.title !== "string" ||
    !responseBody.title.trim() ||
    !isMovieStatus(responseBody.status)
  ) {
    console.error("Admin movie creation API response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The movies service returned incomplete movie information.",
    };
  }

  return {
    ok: true,
    movie: {
      id: responseBody.id,
      slug: responseBody.slug,
      title: responseBody.title,
      status: responseBody.status,
    },
  };
}

export type AdminMovieUpdateServiceResult =
  | { ok: true; data: unknown }
  | {
      ok: false;
      status: number;
      message: string;
      code?: string;
      details?: unknown;
    };

export async function updateAdminMovie(
  movieId: number,
  payload: AdminMovieUpdatePayload,
  idempotencyKey?: string,
): Promise<AdminMovieUpdateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PATCH",
      accessToken,
      headers: {
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie update request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin movie update API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie update API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const body = isRecord(responseBody) ? responseBody : null;
    const apiError =
      body && isRecord(body.error) ? body.error : body;
    const message =
      apiError && typeof apiError.message === "string"
        ? apiError.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to update movies."
          : "The movies service couldn't update this movie. Please try again.";
    const code =
      apiError && typeof apiError.code === "string"
        ? apiError.code
        : undefined;
    const details =
      apiError && "details" in apiError ? apiError.details : undefined;
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
      ...(code ? { code } : {}),
      ...(details !== undefined ? { details } : {}),
    };
  }

  return { ok: true, data: responseBody };
}

export type AdminMoviePhotoCreateServiceResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; message: string };

export type AdminMoviePhotoDeleteServiceResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export type AdminMoviePhotoUpdateServiceResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; message: string };

export async function updateAdminMoviePhoto(
  movieId: number,
  photoId: number,
  payload: import("./types").AdminMoviePhotoUpdatePayload,
): Promise<AdminMoviePhotoUpdateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/photos/${photoId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PATCH",
      accessToken,
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie photo update request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch {
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to update movie photos."
          : response.status === 404
            ? "This photo could not be found."
            : "The movies service couldn't update this photo. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true, data: responseBody };
}

export async function deleteAdminMoviePhoto(
  movieId: number,
  photoId: number,
): Promise<AdminMoviePhotoDeleteServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/photos/${photoId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "DELETE",
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie photo delete request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  if (!response.ok) {
    let responseBody: unknown = null;
    try {
      responseBody = jsonBody(response);
    } catch {
      responseBody = null;
    }

    console.error("Admin movie photo delete API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to delete movie photos."
          : response.status === 404
            ? "This photo could not be found."
            : "The movies service couldn't delete this photo. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true };
}

export async function createAdminMoviePhoto({
  movieId,
  file,
  kind,
  caption,
  idempotencyKey,
}: {
  movieId: number;
  file: File;
  kind: AdminMoviePhotoKind;
  caption?: string;
  idempotencyKey: string;
}): Promise<AdminMoviePhotoCreateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/photos`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  const body = new FormData();
  body.append("kind", kind);
  if (caption !== undefined) body.append("caption", caption);
  body.append("file", file, file.name);

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "POST",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      data: body,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie photo upload request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin movie photo API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie photo API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const body = isRecord(responseBody) ? responseBody : null;
    const apiError =
      body && isRecord(body.error) ? body.error : body;
    const message =
      apiError && typeof apiError.message === "string"
        ? apiError.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to upload movie photos."
          : `The movies service couldn't upload this photo (HTTP ${response.status}).`;
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true, data: responseBody };
}

export type AdminMovieVideoCreateServiceResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; message: string };

export async function createAdminMovieVideo(
  movieId: number,
  payload: AdminMovieVideoCreatePayload,
  idempotencyKey: string,
): Promise<AdminMovieVideoCreateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/videos`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "POST",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie video creation request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin movie video API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie video API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to add movie videos."
          : "The movies service couldn't add this video. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true, data: responseBody };
}

export type AdminMovieVideoUpdateServiceResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; message: string };

export async function updateAdminMovieVideo(
  movieId: number,
  videoId: number,
  payload: import("./types").AdminMovieVideoUpdatePayload,
): Promise<AdminMovieVideoUpdateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/videos/${videoId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PATCH",
      accessToken,
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie video update request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch {
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    const body = isRecord(responseBody) ? responseBody : null;
    const apiError =
      body && isRecord(body.error) ? body.error : body;
    const baseMessage =
      apiError && typeof apiError.message === "string"
        ? apiError.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to update movie videos."
          : response.status === 404
            ? "This video could not be found."
            : `The movies service couldn't update this video (HTTP ${response.status}).`;
    const details =
      apiError && isRecord(apiError.details) ? apiError.details : null;
    const fieldMessages: string[] = [];
    if (details && Array.isArray(details.fields)) {
      for (const fieldError of details.fields) {
        if (
          isRecord(fieldError) &&
          typeof fieldError.field === "string" &&
          Array.isArray(fieldError.messages)
        ) {
          const messages = fieldError.messages.filter(
            (item): item is string => typeof item === "string",
          );
          if (messages.length > 0) {
            fieldMessages.push(
              `${fieldError.field}: ${messages.join(" ")}`,
            );
          }
        }
      }
    }
    const message = [baseMessage, ...fieldMessages].join(" ");
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true, data: responseBody };
}

export type AdminMovieVideoDeleteServiceResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export async function deleteAdminMovieVideo(
  movieId: number,
  videoId: number,
): Promise<AdminMovieVideoDeleteServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/videos/${videoId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "DELETE",
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie video delete request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  if (!response.ok) {
    let responseBody: unknown = null;
    try {
      responseBody = jsonBody(response);
    } catch {
      responseBody = null;
    }

    console.error("Admin movie video delete API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to delete movie videos."
          : response.status === 404
            ? "This video could not be found."
            : "The movies service couldn't delete this video. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true };
}

export type AdminMoviePosterDeleteServiceResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export async function deleteAdminMoviePoster(
  movieId: number,
): Promise<AdminMoviePosterDeleteServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/poster`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "DELETE",
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie poster delete request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  if (!response.ok) {
    let responseBody: unknown = null;
    try {
      responseBody = jsonBody(response);
    } catch {
      responseBody = null;
    }

    console.error("Admin movie poster delete API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to delete movie posters."
          : response.status === 404
            ? "This poster could not be found."
            : "The movies service couldn't delete this poster. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true };
}

export type AdminMoviePosterUpdateServiceResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; message: string };

export async function updateAdminMoviePoster(
  movieId: number,
  file: File,
): Promise<AdminMoviePosterUpdateServiceResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/movies/${movieId}/poster`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The movies service is not configured correctly.",
    };
  }

  const body = new FormData();
  body.append("file", file, file.name);

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PUT",
      accessToken,
      data: body,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin movie poster update request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin movie poster API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin movie poster API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to update movie posters."
          : "The movies service couldn't update this poster. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true, data: responseBody };
}

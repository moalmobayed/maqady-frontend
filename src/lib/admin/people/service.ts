import "server-only";
import { cookies } from "next/headers";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import {
  isAdminCreditMovieOption,
  isAdminPersonDetail,
  isAdminPersonCreated,
  isAdminPeoplePage,
  type AdminCreditMovieOption,
  type AdminCreditMovieOptionsResult,
  type AdminPersonCreatePayload,
  type AdminPersonCreditsPayload,
  type AdminPersonCreateResult,
  type AdminPersonDeleteResult,
  type AdminPersonPhotoDeleteResult,
  type AdminPersonUpdatePayload,
  type AdminPeopleResult,
  type AdminPersonResult,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

/** The parsed JSON body; throws when it is empty or not JSON, as `Response.json()` did. */
function jsonBody(response: BackendResponse): unknown {
  if (response.data === null || typeof response.data === "string") {
    throw new Error("The response body is not JSON.");
  }
  return response.data;
}
const PAGE_SIZE = 20;

const CREDIT_MOVIE_SEARCH_LIMIT = 20;

/**
 * Clearer wording for the photo upload refusals the contract lists, so the
 * admin learns which rule the image broke rather than a generic message.
 */
const PHOTO_ERROR_MESSAGES: Record<string, string> = {
  IMAGE_WRONG_SHAPE:
    "This photo must be square (within 2%) and at least 600 × 600 pixels.",
  IMAGE_TOO_LARGE: "This photo is larger than 10 MB. Export a smaller JPG or PNG.",
  PAYLOAD_TOO_LARGE: "This photo is larger than 10 MB. Export a smaller JPG or PNG.",
  UNSUPPORTED_IMAGE_TYPE:
    "This file is not a readable JPG or PNG. Choose another image.",
  IMAGE_TOO_MANY_PIXELS: "This photo has more than 40 megapixels.",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The `{ error: { code, message } }` envelope, or a flat `{ message }`. */
function backendError(body: unknown): { code?: string; message?: string } {
  const bodyRecord = isRecord(body) ? body : null;
  const errorRecord =
    bodyRecord && isRecord(bodyRecord.error) ? bodyRecord.error : bodyRecord;
  return {
    code:
      errorRecord && typeof errorRecord.code === "string"
        ? errorRecord.code
        : undefined,
    message:
      errorRecord && typeof errorRecord.message === "string"
        ? errorRecord.message
        : undefined,
  };
}

/** Names the credit a `credits.<i>.<field>` validation problem points at. */
function creditValidationMessage(
  body: unknown,
  payload: AdminPersonCreditsPayload,
): string | undefined {
  if (!isRecord(body) || !isRecord(body.error)) return undefined;
  const details = body.error.details;
  if (!isRecord(details) || !Array.isArray(details.fields)) return undefined;
  for (const field of details.fields) {
    if (!isRecord(field) || typeof field.field !== "string") continue;
    const match = /^credits\.(\d+)\.(\w+)$/.exec(field.field);
    if (!match) continue;
    const credit = payload.credits[Number(match[1])];
    const messages = Array.isArray(field.messages)
      ? field.messages.filter((item): item is string => typeof item === "string")
      : [];
    if (match[2] === "movieId") {
      return "One of the selected movies no longer exists. Reload the page and try again.";
    }
    if (credit && messages.length) {
      return `Credit ${Number(match[1]) + 1} (${credit.role}): ${messages.join(", ")}`;
    }
  }
  return undefined;
}

/**
 * One page of the admin people list. With `pageQuery` it asks in page mode (`page`,
 * `pageSize`, `sort`, `order`, plus `q` and `roleGroup`); otherwise it follows `cursor`.
 */
export async function getAdminPeople(
  cursor?: string,
  pageQuery?: Record<string, string>,
): Promise<AdminPeopleResult> {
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
    response = await backendRequest("admin/people", {
      accessToken,
      params: pageQuery ?? { limit: PAGE_SIZE, cursor },
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return {
        ok: false,
        status: 500,
        message: "The people service is not configured correctly.",
      };
    }
    console.error("Admin people request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin people API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const apiMessage = backendError(response.data).message;
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view people."
          : response.status === 400 && apiMessage
            ? apiMessage
            : "The people service couldn't load this page. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = jsonBody(response);
  } catch (error) {
    console.error("Admin people API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The people service returned an unreadable response.",
    };
  }

  if (!isAdminPeoplePage(payload)) {
    console.error("Admin people API response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The people service returned incomplete information.",
    };
  }

  return { ok: true, data: payload };
}

export async function createAdminPerson(
  payload: AdminPersonCreatePayload,
  idempotencyKey: string,
): Promise<AdminPersonCreateResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl("admin/people");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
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
    console.error("Admin person creation request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin person creation API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The people service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin person creation API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to create people."
          : "The people service couldn't create this person. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  if (!isAdminPersonCreated(responseBody)) {
    console.error("Admin person creation response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The people service returned incomplete creation details.",
    };
  }

  return { ok: true, person: responseBody };
}

export async function updateAdminPerson(
  id: number,
  payload: AdminPersonUpdatePayload,
  idempotencyKey: string,
): Promise<AdminPersonResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/people/${id}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PATCH",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin person update request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin person update API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The people service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin person update API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const message =
      isRecord(responseBody) && typeof responseBody.message === "string"
        ? responseBody.message
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to update this person."
          : "The people service couldn't update this person. Please try again.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  if (!isAdminPersonDetail(responseBody) || responseBody.id !== id) {
    console.error("Admin person update response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The people service returned incomplete person details.",
    };
  }

  return { ok: true, data: responseBody };
}

export async function uploadAdminPersonPhoto(
  id: number,
  file: File,
  idempotencyKey: string,
): Promise<AdminPersonResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/people/${id}/photo`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
    };
  }

  const body = new FormData();
  body.append("file", file, file.name);

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PUT",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      data: body,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin person photo upload request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin person photo API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The people service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin person photo API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const bodyRecord = isRecord(responseBody) ? responseBody : null;
    const errorRecord =
      bodyRecord && isRecord(bodyRecord.error) ? bodyRecord.error : bodyRecord;
    const code =
      errorRecord && typeof errorRecord.code === "string"
        ? errorRecord.code
        : undefined;
    const message =
      (code ? PHOTO_ERROR_MESSAGES[code] : undefined) ??
      (errorRecord && typeof errorRecord.message === "string"
        ? errorRecord.message
        : bodyRecord && typeof bodyRecord.message === "string"
          ? bodyRecord.message
          : undefined) ??
      (code === "IDEMPOTENCY_KEY_REUSED"
        ? "This upload key was already used for a different file. Select the image again to start a new upload."
        : response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to upload this photo."
          : "The people service couldn't upload this photo. Please try again.");
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
      ...(code ? { code } : {}),
    };
  }

  if (!isAdminPersonDetail(responseBody) || responseBody.id !== id) {
    console.error("Admin person photo response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The people service returned incomplete person details.",
    };
  }

  return { ok: true, data: responseBody };
}

export async function deleteAdminPersonPhoto(
  id: number,
  idempotencyKey: string,
): Promise<AdminPersonPhotoDeleteResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/people/${id}/photo`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "DELETE",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin person photo deletion request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error(
      "Admin person photo deletion API returned an unsuccessful response:",
      {
        status: response.status,
        requestId: response.headers["x-request-id"],
      },
    );
    let message =
      response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to delete this photo."
        : "The people service couldn't delete this photo. Please try again.";
    try {
      const responseBody: unknown = jsonBody(response);
      if (isRecord(responseBody) && typeof responseBody.message === "string") {
        message = responseBody.message;
      }
    } catch (error) {
      console.error(
        "Admin person photo deletion API returned invalid error JSON:",
        error,
      );
    }

    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true };
}

export async function deleteAdminPerson(
  id: number,
  idempotencyKey: string,
): Promise<AdminPersonDeleteResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/people/${id}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "DELETE",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin person deletion request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin person deletion API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    let message =
      response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to delete this person."
        : "The people service couldn't delete this person. Please try again.";
    try {
      const responseBody: unknown = jsonBody(response);
      if (isRecord(responseBody) && typeof responseBody.message === "string") {
        message = responseBody.message;
      }
    } catch (error) {
      console.error("Admin person deletion API returned invalid error JSON:", error);
    }

    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message,
    };
  }

  return { ok: true };
}

export async function getAdminPersonById(id: number): Promise<AdminPersonResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/people/${id}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin person request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  if (!response.ok) {
    console.error("Admin person API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view this person."
          : response.status === 404
            ? "This person could not be found."
            : "The people service couldn't load this person. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = jsonBody(response);
  } catch (error) {
    console.error("Admin person API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The people service returned an unreadable response.",
    };
  }

  if (!isAdminPersonDetail(payload) || payload.id !== id) {
    console.error("Admin person API response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The people service returned incomplete person details.",
    };
  }

  return { ok: true, data: payload };
}

export async function getAdminPersonBySlug(
  slug: string,
): Promise<AdminPersonResult> {
  const cursors = new Set<string>();
  let cursor: string | undefined;

  while (true) {
    const result = await getAdminPeople(cursor);
    if (!result.ok) return result;

    const person = result.data.items.find((item) => item.slug === slug);
    if (person) return getAdminPersonById(person.id);

    const nextCursor = result.data.nextCursor ?? undefined;
    if (!nextCursor) break;
    if (cursors.has(nextCursor)) {
      console.error("Admin people slug lookup returned a repeated cursor.");
      return {
        ok: false,
        status: 502,
        message: "The people service returned an invalid page sequence.",
      };
    }
    cursors.add(nextCursor);
    cursor = nextCursor;
  }

  return {
    ok: false,
    status: 404,
    message: "This person could not be found.",
  };
}

export async function replaceAdminPersonCredits(
  id: number,
  payload: AdminPersonCreditsPayload,
  idempotencyKey: string,
): Promise<AdminPersonResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }

  const endpoint = apiUrl(`admin/people/${id}/credits`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The people service is not configured correctly.",
    };
  }

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      method: "PUT",
      accessToken,
      headers: {
        "Idempotency-Key": idempotencyKey,
      },
      data: payload,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin person credits request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the people service. Please try again.",
    };
  }

  let responseBody: unknown;
  try {
    responseBody = jsonBody(response);
  } catch (error) {
    console.error("Admin person credits API returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The people service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin person credits API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    const { code, message } = backendError(responseBody);
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        (code === "VALIDATION_FAILED"
          ? creditValidationMessage(responseBody, payload)
          : undefined) ??
        message ??
        (response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to change this filmography."
          : "The people service couldn't save this filmography. Please try again."),
      ...(code ? { code } : {}),
    };
  }

  if (!isAdminPersonDetail(responseBody) || responseBody.id !== id) {
    console.error("Admin person credits response did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The people service returned incomplete person details.",
    };
  }

  return { ok: true, data: responseBody };
}

/** Movies whose title contains `query`, for the "Add credit" picker. */
export async function searchAdminCreditMovies(
  query: string,
): Promise<AdminCreditMovieOptionsResult> {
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
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("limit", String(CREDIT_MOVIE_SEARCH_LIMIT));

  let response: BackendResponse;
  try {
    response = await backendRequest(endpoint.toString(), {
      accessToken,
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    console.error("Admin credit movie search request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the movies service. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = jsonBody(response);
  } catch (error) {
    console.error("Admin credit movie search returned invalid JSON:", error);
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an unreadable response.",
    };
  }

  if (!response.ok) {
    console.error("Admin credit movie search returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"],
    });
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to search movies."
          : backendError(payload).message ??
            "The movies service couldn't search movies. Please try again.",
    };
  }

  if (!isRecord(payload) || !Array.isArray(payload.items)) {
    console.error("Admin credit movie search did not match its contract.");
    return {
      ok: false,
      status: 502,
      message: "The movies service returned an invalid page.",
    };
  }

  const movies: AdminCreditMovieOption[] = [];
  for (const item of payload.items) {
    const option = isRecord(item)
      ? {
          id: item.id,
          title: item.title,
          releaseDate: item.releaseDate ?? null,
          status: item.status,
        }
      : null;
    if (!isAdminCreditMovieOption(option)) {
      console.error("Admin credit movie search item did not match its contract.");
      return {
        ok: false,
        status: 502,
        message: "The movies service returned incomplete movie details.",
      };
    }
    movies.push(option);
  }

  return { ok: true, data: movies };
}

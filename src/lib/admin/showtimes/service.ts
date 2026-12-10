import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import type {
  AdminShowtimeCreateResult,
  AdminShowtimeDetail,
  AdminShowtimeDetailResult,
  AdminShowtimeItem,
  AdminShowtimeCheckResult,
  AdminShowtimeCancellationPreview,
  AdminShowtimesPage,
  AdminShowtimesResult,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function nonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isMoney(value: unknown): boolean {
  return isRecord(value) &&
    typeof value.amount === "number" &&
    typeof value.currency === "string";
}

function isShowtimeItem(value: unknown): value is AdminShowtimesPage["items"][number] {
  if (!isRecord(value) || !positiveId(value.id) || !isRecord(value.movie) ||
      !positiveId(value.movie.id) || typeof value.movie.title !== "string" ||
      typeof value.movie.runtimeMinutes !== "number" ||
      typeof value.movie.ageRating !== "string" ||
      !isRecord(value.hall) || !positiveId(value.hall.id) ||
      typeof value.hall.name !== "string" || typeof value.hall.format !== "string") {
    return false;
  }
  if (typeof value.startsAt !== "string" || typeof value.endsAt !== "string" ||
      typeof value.cleaningEndsAt !== "string" || typeof value.cinemaDate !== "string" ||
      typeof value.startTime !== "string" || typeof value.status !== "string" ||
      typeof value.seatCapacity !== "number" || typeof value.seatsSold !== "number" ||
      typeof value.soldShare !== "number" ||
      !isRecord(value.prices) || !isMoney(value.prices.front) ||
      !isMoney(value.prices.middle) || !isMoney(value.prices.back) ||
      !isMoney(value.fromPrice)) {
    return false;
  }
  return true;
}

function parsePage(value: unknown): AdminShowtimesPage | null {
  if (!isRecord(value) || !isRecord(value.theater) ||
      !positiveId(value.theater.id) || typeof value.theater.name !== "string" ||
      typeof value.theater.status !== "string" ||
      typeof value.cinemaDate !== "string" || !isRecord(value.window) ||
      typeof value.window.opensAt !== "string" || typeof value.window.closesAt !== "string" ||
      !Array.isArray(value.halls) || !Array.isArray(value.days) ||
      !Array.isArray(value.items) || typeof value.total !== "number") {
    return null;
  }
  if (!value.items.every(isShowtimeItem)) return null;
  return value as unknown as AdminShowtimesPage;
}

export async function getAdminShowtimes(
  theaterId: number,
  date: string,
  cursor?: string,
  limit = 20,
): Promise<AdminShowtimesResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return { ok: false, status: 401, message: "Your staff session has expired. Please sign in again." };
  }
  const endpoint = apiUrl("admin/showtimes");
  if (!endpoint) {
    return { ok: false, status: 500, message: "The showtime service is not configured correctly." };
  }
  endpoint.searchParams.set("limit", String(limit));
  endpoint.searchParams.set("theaterId", String(theaterId));
  endpoint.searchParams.set("date", date);
  if (cursor) endpoint.searchParams.set("cursor", cursor);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      cache: "no-store",
      headers: { accept: "application/json", authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin showtimes request failed:", error);
    return { ok: false, status: 502, message: "We couldn't reach the showtime service. Please try again." };
  }
  if (!response.ok) {
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message: response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to view showtimes."
        : "The showtime service couldn't load this schedule. Please try again.",
    };
  }

  let payload: unknown;
  try { payload = await response.json(); } catch {
    return { ok: false, status: 502, message: "The showtime service returned unreadable data." };
  }
  const data = parsePage(payload);
  if (!data) {
    return { ok: false, status: 502, message: "The showtime service returned incomplete information." };
  }
  return { ok: true, data };
}

export async function createAdminShowtimes(
  idempotencyKey: string,
  payload: {
    movieId: number;
    hallId: number;
    dates: string[];
    startTime: string;
    prices: {
      front: { amount: number; currency: string };
      middle: { amount: number; currency: string };
      back: { amount: number; currency: string };
    };
    skipUnavailable: boolean;
  },
): Promise<
  | { ok: true; data: AdminShowtimeCreateResult }
  | { ok: false; status: number; message: string }
> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return { ok: false, status: 401, message: "Your staff session has expired. Please sign in again." };
  }
  const endpoint = apiUrl("admin/showtimes");
  if (!endpoint) {
    return { ok: false, status: 500, message: "The showtime service is not configured correctly." };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin showtime create request failed:", error);
    return { ok: false, status: 502, message: "We couldn't reach the showtime service. Please try again." };
  }

  let responsePayload: unknown;
  try {
    responsePayload = await response.json();
  } catch {
    return { ok: false, status: 502, message: "The showtime service returned unreadable data." };
  }
  if (!response.ok) {
    const apiMessage = isRecord(responsePayload) && typeof responsePayload.message === "string"
      ? responsePayload.message
      : "The showtime could not be created.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message: response.status === 401 || response.status === 403
        ? "Your staff session is not authorized to create showtimes."
        : apiMessage,
    };
  }
  if (!isRecord(responsePayload) || !Array.isArray(responsePayload.results) ||
      typeof responsePayload.createdCount !== "number" ||
      typeof responsePayload.skippedCount !== "number") {
    return { ok: false, status: 502, message: "The showtime service returned incomplete information." };
  }
  return { ok: true, data: responsePayload as unknown as AdminShowtimeCreateResult };
}

export async function getAdminShowtimeDetail(
  showtimeId: number,
): Promise<AdminShowtimeDetailResult> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }
  const endpoint = apiUrl(`admin/showtimes/${showtimeId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The showtime service is not configured correctly.",
    };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin showtime detail request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the showtime service. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      status: 502,
      message: "The showtime service returned unreadable data.",
    };
  }
  if (!response.ok) {
    const apiMessage =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "The showtime could not be loaded.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view showtimes."
          : apiMessage,
    };
  }
  if (
    !isRecord(payload) ||
    !positiveId(payload.id) ||
    !isRecord(payload.movie) ||
    !isRecord(payload.theater) ||
    !isRecord(payload.hall) ||
    typeof payload.bookingCount !== "number" ||
    !isMoney(payload.revenue) ||
    !isRecord(payload.prices)
  ) {
    return {
      ok: false,
      status: 502,
      message: "The showtime service returned incomplete information.",
    };
  }
  return {
    ok: true,
    data: payload as unknown as AdminShowtimeDetail,
  };
}

export async function updateAdminShowtime(
  showtimeId: number,
  idempotencyKey: string,
  payload: {
    prices: {
      front: { amount: number; currency: string };
      middle: { amount: number; currency: string };
      back: { amount: number; currency: string };
    };
  },
): Promise<
  | { ok: true; data: AdminShowtimeItem }
  | { ok: false; status: number; message: string }
> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }
  const endpoint = apiUrl(`admin/showtimes/${showtimeId}`);
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The showtime service is not configured correctly.",
    };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "PATCH",
      cache: "no-store",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin showtime update request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the showtime service. Please try again.",
    };
  }

  let responsePayload: unknown;
  try {
    responsePayload = await response.json();
  } catch {
    return {
      ok: false,
      status: 502,
      message: "The showtime service returned unreadable data.",
    };
  }
  if (!response.ok) {
    const apiMessage =
      isRecord(responsePayload) && typeof responsePayload.message === "string"
        ? responsePayload.message
        : "The showtime could not be updated.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to update showtimes."
          : apiMessage,
    };
  }
  if (!isRecord(responsePayload) || !isShowtimeItem(responsePayload)) {
    return {
      ok: false,
      status: 502,
      message: "The showtime service returned incomplete information.",
    };
  }
  return { ok: true, data: responsePayload };
}

export async function checkAdminShowtimes(payload: {
  movieId: number;
  hallId: number;
  dates: string[];
  startTime: string;
}): Promise<
  | { ok: true; data: AdminShowtimeCheckResult }
  | { ok: false; status: number; message: string }
> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }
  const endpoint = apiUrl("admin/showtime-checks");
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The showtime availability service is not configured correctly.",
    };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin showtime availability request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the showtime availability service. Please try again.",
    };
  }

  let responsePayload: unknown;
  try {
    responsePayload = await response.json();
  } catch {
    return {
      ok: false,
      status: 502,
      message: "The showtime availability service returned unreadable data.",
    };
  }
  if (!response.ok) {
    const apiMessage =
      isRecord(responsePayload) && typeof responsePayload.message === "string"
        ? responsePayload.message
        : "Showtime availability couldn't be checked.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to check showtime availability."
          : apiMessage,
    };
  }

  if (
    !isRecord(responsePayload) ||
    !isRecord(responsePayload.movie) ||
    !positiveId(responsePayload.movie.id) ||
    typeof responsePayload.movie.title !== "string" ||
    typeof responsePayload.movie.runtimeMinutes !== "number" ||
    !isRecord(responsePayload.hall) ||
    !positiveId(responsePayload.hall.id) ||
    typeof responsePayload.hall.name !== "string" ||
    typeof responsePayload.hall.format !== "string" ||
    !positiveId(responsePayload.theaterId) ||
    typeof responsePayload.startTime !== "string" ||
    !Array.isArray(responsePayload.results) ||
    !responsePayload.results.every(
      (item) =>
        isRecord(item) &&
        typeof item.cinemaDate === "string" &&
        typeof item.result === "string" &&
        Array.isArray(item.conflicts) &&
        Array.isArray(item.suggestions),
    )
  ) {
    return {
      ok: false,
      status: 502,
      message: "The showtime availability service returned incomplete information.",
    };
  }
  return {
    ok: true,
    data: responsePayload as unknown as AdminShowtimeCheckResult,
  };
}

export async function getAdminShowtimeCancellationPreview(
  showtimeId: number,
): Promise<
  | { ok: true; data: AdminShowtimeCancellationPreview }
  | { ok: false; status: number; message: string }
> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      message: "Your staff session has expired. Please sign in again.",
    };
  }
  const endpoint = apiUrl(
    `admin/showtimes/${showtimeId}/cancellation-preview`,
  );
  if (!endpoint) {
    return {
      ok: false,
      status: 500,
      message: "The cancellation preview service is not configured correctly.",
    };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin showtime cancellation preview request failed:", error);
    return {
      ok: false,
      status: 502,
      message: "We couldn't reach the cancellation preview service. Please try again.",
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return {
      ok: false,
      status: 502,
      message: "The cancellation preview service returned unreadable data.",
    };
  }
  if (!response.ok) {
    const apiMessage =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "Cancellation impact couldn't be loaded.";
    return {
      ok: false,
      status: response.status >= 500 ? 502 : response.status,
      message:
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to view cancellation details."
          : apiMessage,
    };
  }
  if (
    !isRecord(payload) ||
    payload.showtimeId !== showtimeId ||
    typeof payload.cancellable !== "boolean" ||
    !nonNegativeInteger(payload.bookingCount) ||
    !nonNegativeInteger(payload.seatCount) ||
    !isMoney(payload.refundedOnline) ||
    !isMoney(payload.owedAtCounter) ||
    !nonNegativeInteger(payload.liveHoldCount) ||
    !nonNegativeInteger(payload.emailCount) ||
    !nonNegativeInteger(payload.smsCount)
  ) {
    return {
      ok: false,
      status: 502,
      message: "The cancellation preview service returned incomplete information.",
    };
  }
  return {
    ok: true,
    data: payload as unknown as AdminShowtimeCancellationPreview,
  };
}


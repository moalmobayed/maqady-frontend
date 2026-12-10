import "server-only";
import { cache } from "react";
import {
  isTheaterDetails,
  isTheaterShowtimes,
  isTheatersData,
  type TheaterDetailsResult,
  type TheaterShowtimesResult,
  type TheatersLoadError,
  type TheatersResult,
} from "./types";
import { backendRequest, BackendUnreachableError } from "@/lib/http/server";

const REQUEST_TIMEOUT_MS = 60_000;

function failure(kind: TheatersLoadError["kind"], message: string): TheatersResult {
  return { ok: false, error: { kind, message } };
}

async function requestJson(path: string, label: string) {
  try {
    const response = await backendRequest(path, { timeoutMs: REQUEST_TIMEOUT_MS });
    if (!response.ok) {
      if (response.status === 404) return { ok: false as const, error: { kind: "not-found" as const, message: "Theater not found." } };
      console.error(`${label} returned an unsuccessful response:`, response.status);
      return { ok: false as const, error: { kind: "http" as const, message: "We couldn't load the theater information. Please try again." } };
    }
    if (typeof response.data === "string") throw new Error(`${label} returned invalid JSON.`);
    return { ok: true as const, data: response.data };
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return { ok: false as const, error: { kind: "configuration" as const, message: "The theater service URL is invalid." } };
    }
    console.error(`${label} request failed:`, error);
    return { ok: false as const, error: { kind: "network" as const, message: "We couldn't reach the theater service. Please try again shortly." } };
  }
}

/** A public theater by id or by slug (current or old; the response carries the current one). */
export const getTheaterDetails = cache(async (id: number | string): Promise<TheaterDetailsResult> => {
  const result = await requestJson(`theaters/${encodeURIComponent(String(id))}`, "Theater details");
  if (!result.ok) return result.error.kind === "not-found" ? result : { ok: false, error: result.error };
  if (!isTheaterDetails(result.data) || (typeof id === "number" && result.data.id !== id)) {
    console.error(`Theater ${id} detail response did not match the expected contract.`);
    return { ok: false, error: { kind: "invalid-response", message: "The theater service returned incomplete details." } };
  }
  return { ok: true, data: result.data };
});

export const getTheaterShowtimes = cache(async (id: number): Promise<TheaterShowtimesResult> => {
  const result = await requestJson(`theaters/${id}/showtimes`, "Theater showtimes");
  if (!result.ok) return { ok: false, error: result.error.kind === "not-found" ? { kind: "http", message: "The theater showtimes are unavailable." } : result.error };
  if (!isTheaterShowtimes(result.data) || result.data.theaterId !== id) {
    console.error(`Theater ${id} showtime response did not match the expected contract.`);
    return { ok: false, error: { kind: "invalid-response", message: "The theater service returned incomplete showtimes." } };
  }
  return { ok: true, data: result.data };
});

async function fetchTheaters(): Promise<TheatersResult> {
  const result = await requestJson("theaters", "Theaters");
  if (!result.ok) return { ok: false, error: result.error.kind === "not-found" ? { kind: "http", message: "The theaters directory is unavailable." } : result.error };
  if (!isTheatersData(result.data)) return failure("invalid-response", "The theater service returned incomplete information.");
  return { ok: true, data: result.data };
}

export const getTheaters = cache(fetchTheaters);

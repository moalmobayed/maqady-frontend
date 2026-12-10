import "server-only";
import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";
import type {
  AdminShowtimeFormOptions,
  AdminShowtimeHallOption,
  AdminShowtimeMovieOption,
  AdminShowtimeOptionsResult,
  AdminShowtimeTheaterOption,
} from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
const PAGE_LIMIT = 100;
/** A guard against a cursor that never ends: 50 pages of 100 is far beyond any real catalog. */
const MAX_PAGES = 50;

type Failure = { ok: false; status: number; message: string };
type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function failure(status: number, message: string): Failure {
  return { ok: false, status, message };
}

/**
 * Reads every page of a cursor-paginated admin list, following `nextCursor` until it is null.
 * Items that fail `parse` are skipped one by one rather than failing the whole list.
 */
async function readAllPages<T>(
  path: string,
  query: Record<string, string>,
  parse: (item: unknown) => T | null,
): Promise<{ ok: true; items: T[]; pages: Json[] } | Failure> {
  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return failure(401, "Your staff session has expired. Please sign in again.");

  const items: T[] = [];
  const pages: Json[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const endpoint = apiUrl(path);
    if (!endpoint) return failure(500, "The admin service is not configured correctly.");
    endpoint.searchParams.set("limit", String(PAGE_LIMIT));
    for (const [key, value] of Object.entries(query)) endpoint.searchParams.set(key, value);
    if (cursor) endpoint.searchParams.set("cursor", cursor);

    let response: Response;
    try {
      response = await fetch(endpoint, {
        cache: "no-store",
        headers: { accept: "application/json", authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      console.error(`Admin ${path} request failed:`, error);
      return failure(502, "We couldn't reach the admin service. Please try again.");
    }
    if (!response.ok) {
      return failure(
        response.status >= 500 ? 502 : response.status,
        response.status === 401 || response.status === 403
          ? "Your staff session is not authorized to schedule showtimes."
          : "The admin service couldn't load the scheduling choices. Please try again.",
      );
    }
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return failure(502, "The admin service returned unreadable data.");
    }
    if (!isRecord(payload) || !Array.isArray(payload.items)) {
      return failure(502, "The admin service returned incomplete information.");
    }
    pages.push(payload);
    for (const item of payload.items) {
      const parsed = parse(item);
      if (parsed) items.push(parsed);
    }
    cursor = typeof payload.nextCursor === "string" && payload.nextCursor ? payload.nextCursor : null;
    if (!cursor) return { ok: true, items, pages };
  }
  return { ok: true, items, pages };
}

function parseMovie(value: unknown): AdminShowtimeMovieOption | null {
  if (!isRecord(value) || !positiveId(value.id) || typeof value.title !== "string" ||
      typeof value.runtimeMinutes !== "number") {
    return null;
  }
  return {
    id: value.id,
    title: value.title,
    runtimeMinutes: value.runtimeMinutes,
    ageRating: typeof value.ageRating === "string" ? value.ageRating : "",
  };
}

function parseTheater(value: unknown): AdminShowtimeTheaterOption | null {
  if (!isRecord(value) || !positiveId(value.id) || typeof value.name !== "string" ||
      typeof value.status !== "string") {
    return null;
  }
  return {
    id: value.id,
    name: value.name,
    status: value.status,
    hallCount: typeof value.hallCount === "number" ? value.hallCount : 0,
  };
}

function parseHall(value: unknown): AdminShowtimeHallOption | null {
  if (!isRecord(value) || !positiveId(value.id) || typeof value.name !== "string" ||
      value.status !== "active") {
    return null;
  }
  return {
    id: value.id,
    name: value.name,
    format: typeof value.format === "string" ? value.format : "standard",
    seatCount: typeof value.seatCount === "number" ? value.seatCount : 0,
  };
}

/**
 * Everything the New showtime form chooses from. `POST /admin/showtimes` only schedules a
 * Now showing movie in an active hall; the theater's own status is not checked, so every
 * theater is offered and its active halls are loaded when it is picked.
 */
export async function getAdminShowtimeFormOptions(): Promise<
  AdminShowtimeOptionsResult<AdminShowtimeFormOptions>
> {
  const [movies, theaters] = await Promise.all([
    readAllPages("admin/movies", { status: "now_showing" }, parseMovie),
    readAllPages("admin/theaters", {}, parseTheater),
  ]);
  if (!movies.ok) return movies;
  if (!theaters.ok) return theaters;
  const counts = movies.pages[0]?.statusCounts;
  const comingSoonCount =
    isRecord(counts) && typeof counts.comingSoon === "number" ? counts.comingSoon : 0;
  return {
    ok: true,
    data: {
      movies: [...movies.items].sort((a, b) => a.title.localeCompare(b.title)),
      comingSoonCount,
      theaters: theaters.items,
    },
  };
}

/** The theater's active halls, in the backend's name order. */
export async function getAdminShowtimeHallOptions(
  theaterId: number,
): Promise<AdminShowtimeOptionsResult<AdminShowtimeHallOption[]>> {
  const halls = await readAllPages(
    `admin/theaters/${theaterId}/halls`,
    { status: "active" },
    parseHall,
  );
  if (!halls.ok) {
    return halls.status === 404
      ? failure(404, "That theater no longer exists.")
      : halls;
  }
  return { ok: true, data: halls.items };
}

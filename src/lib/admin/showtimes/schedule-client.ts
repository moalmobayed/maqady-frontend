"use client";

import { ApiError, http } from "@/lib/http/client";
import type { AdminShowtimesPage } from "./types";

/** Every query key of a theater's day schedule starts with this. */
export const ADMIN_SHOWTIME_SCHEDULE_KEY = ["admin", "showtimes", "schedule"] as const;

/** A guard against a cursor that never ends; a day never holds anywhere near 20 × 100 showtimes. */
const MAX_PAGES = 20;

/**
 * A theater's whole schedule for one cinema date (`GET /api/admin/showtimes`), every page
 * merged into one, so the timeline and the table see all of the day's showtimes.
 */
export async function fetchAdminShowtimeDay(
  theaterId: number,
  date: string,
  signal?: AbortSignal,
): Promise<AdminShowtimesPage> {
  let merged: AdminShowtimesPage | null = null;
  let cursor: string | null = null;
  const seen = new Set<string>();
  for (let index = 0; index < MAX_PAGES; index += 1) {
    const response: { data: AdminShowtimesPage | null } = await http.get<AdminShowtimesPage>("/api/admin/showtimes", {
      params: { limit: 100, theaterId, date, ...(cursor ? { cursor } : {}) },
      signal,
    });
    const data = response.data;
    if (!data || !Array.isArray(data.items)) {
      throw new ApiError("The showtime service returned incomplete information.", 502);
    }
    merged = merged ? { ...data, items: [...merged.items, ...data.items] } : data;
    cursor = data.nextCursor;
    if (!cursor) break;
    if (seen.has(cursor)) throw new ApiError("The showtime service returned an invalid page sequence.", 502);
    seen.add(cursor);
  }
  if (!merged) throw new ApiError("The showtime service returned no schedule.", 502);
  return { ...merged, nextCursor: null };
}

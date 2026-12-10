"use client";

import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { ApiError, http } from "@/lib/http/client";
import { cinemaDateRange } from "@/lib/admin/list-query";
import {
  parseAdminActivityPage,
  type AdminActivityEntry,
} from "./types";

export const adminActivityKeys = {
  list: ["admin", "activity"] as const,
};

/** One page of the activity log for the table's page, sort and filters. */
export async function fetchAdminActivityPage(
  state: TableQueryState,
  signal?: AbortSignal,
): Promise<PageResult<AdminActivityEntry>> {
  const { period, ...filters } = state.filters;
  const response = await http.get<unknown>("/api/admin/activity", {
    params: pageParams({ ...state, filters }, cinemaDateRange(period)),
    signal,
  });

  const page = parseAdminActivityPage(response.data);
  if (!page) {
    console.error("Admin activity page response did not match its contract.");
    throw new ApiError("The activity log service returned an invalid page.", 502);
  }

  return page;
}

"use client";

import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { ApiError, http } from "@/lib/http/client";
import {
  isAdminPeoplePage,
  type AdminPeopleRoleCounts,
  type AdminPerson,
} from "./types";

/** Every query key of the people directory starts with this, so one invalidation refreshes it. */
export const ADMIN_PEOPLE_LIST_KEY = ["admin", "people", "list"] as const;

/** The API's role groups, in the order the directory shows them. */
export const ADMIN_PEOPLE_ROLE_GROUPS = [
  { value: "actors", label: "Actors", countKey: "actor" },
  { value: "directors", label: "Directors", countKey: "director" },
  { value: "writers", label: "Writers", countKey: "writer" },
  { value: "crew", label: "Crew", countKey: "crew" },
] as const;

/** The API searches names with two characters or more; a shorter search means "all". */
function searchText(q: string) {
  const trimmed = q.trim();
  return trimmed.length >= 2 ? trimmed : "";
}

function numberField(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

async function getPeoplePage(params: Record<string, string | number>, signal: AbortSignal) {
  const { data } = await http.get<unknown>("/api/admin/people", { params, signal });
  if (!isAdminPeoplePage(data)) {
    console.error("Admin people page response did not match its contract.");
    throw new ApiError("The people service returned incomplete information.", 502);
  }
  return data as typeof data & { page?: unknown; pageSize?: unknown; totalPages?: unknown };
}

/** One page of the people directory in page mode (`GET /admin/people?page=…`). */
export async function fetchAdminPeopleTablePage(
  state: TableQueryState,
  signal: AbortSignal,
): Promise<PageResult<AdminPerson>> {
  const data = await getPeoplePage(pageParams({ ...state, q: searchText(state.q) }), signal);
  return {
    items: data.items,
    total: data.total,
    page: numberField(data.page, state.page),
    pageSize: numberField(data.pageSize, state.pageSize),
    totalPages: Math.max(1, numberField(data.totalPages, 1)),
  };
}

/**
 * How many people match the search in each role group: one single-row page per group,
 * read for its `total`.
 */
export async function fetchAdminPeopleRoleCounts(q: string, signal: AbortSignal): Promise<AdminPeopleRoleCounts> {
  const search = searchText(q);
  const base = { page: 1, pageSize: 1, ...(search ? { q: search } : {}) };
  const [all, ...groups] = await Promise.all([
    getPeoplePage(base, signal),
    ...ADMIN_PEOPLE_ROLE_GROUPS.map((group) => getPeoplePage({ ...base, roleGroup: group.value }, signal)),
  ]);
  const counts: AdminPeopleRoleCounts = { all: all.total, actor: 0, director: 0, writer: 0, crew: 0 };
  ADMIN_PEOPLE_ROLE_GROUPS.forEach((group, index) => {
    counts[group.countKey] = groups[index].total;
  });
  return counts;
}

/** Permanently deletes a person (`DELETE /api/admin/people/:id`). */
export async function deleteAdminPersonFromList(personId: number, idempotencyKey: string): Promise<void> {
  try {
    await http.delete(`/api/admin/people/${personId}`, { headers: { "Idempotency-Key": idempotencyKey } });
  } catch (error) {
    if (error instanceof ApiError && error.status !== 0 && !error.message.startsWith("Something went wrong")) {
      throw error;
    }
    throw new ApiError("We couldn't delete this person. Please try again.", error instanceof ApiError ? error.status : 0);
  }
}

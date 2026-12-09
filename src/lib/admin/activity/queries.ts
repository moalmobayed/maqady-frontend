"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  parseAdminActivityPage,
  type AdminActivityPage,
} from "./types";

export const adminActivityKeys = {
  list: ["admin", "activity"] as const,
};

async function fetchAdminActivityPage(
  cursor: string | null,
  signal?: AbortSignal,
): Promise<AdminActivityPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);

  const query = params.toString();
  const response = await fetch(
    query ? `/api/admin/activity?${query}` : "/api/admin/activity",
    {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal,
    },
  );

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin activity page returned invalid JSON:", error);
    throw new Error("The activity log service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "We couldn't load the activity log. Please try again.";
    throw new Error(message);
  }

  const page = parseAdminActivityPage(payload);
  if (!page) {
    console.error("Admin activity page response did not match its contract.");
    throw new Error("The activity log service returned an invalid page.");
  }

  return page;
}

export function useAdminActivityInfinite() {
  return useInfiniteQuery({
    queryKey: adminActivityKeys.list,
    queryFn: ({ pageParam, signal }) =>
      fetchAdminActivityPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0,
  });
}

"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  isAdminMessageDetail,
  isAdminMessageLogPage,
  type AdminMessageDetail,
  type AdminMessageLogPage,
} from "./types";

export const adminMessageKeys = {
  list: ["admin", "messages", "list"] as const,
  detail: (id: number | null) => ["admin", "messages", "detail", id] as const,
};

function getErrorMessage(payload: unknown, fallback: string) {
  return typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof payload.message === "string"
    ? payload.message
    : fallback;
}

async function fetchAdminMessagesPage(
  cursor: string | null,
  signal?: AbortSignal,
): Promise<AdminMessageLogPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  const response = await fetch(
    query ? `/api/admin/messages?${query}` : "/api/admin/messages",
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
    console.error("Admin messages page returned invalid JSON:", error);
    throw new Error("The message log service returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(payload, "We couldn't load messages. Please try again."),
    );
  }
  if (!isAdminMessageLogPage(payload)) {
    console.error("Admin messages page response did not match its contract.");
    throw new Error("The message log service returned an invalid page.");
  }

  return payload;
}

async function fetchAdminMessageDetail(
  id: number,
  signal?: AbortSignal,
): Promise<AdminMessageDetail> {
  const response = await fetch(`/api/admin/messages/${id}`, {
    cache: "no-store",
    headers: { accept: "application/json" },
    signal,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin message detail returned invalid JSON:", error);
    throw new Error("The message detail service returned unreadable data.");
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(
        payload,
        "We couldn't load this message. Please try again.",
      ),
    );
  }
  if (!isAdminMessageDetail(payload) || payload.id !== id) {
    console.error("Admin message detail response did not match its contract.");
    throw new Error("The message detail service returned invalid information.");
  }

  return payload;
}

export function useAdminMessagesInfinite() {
  return useInfiniteQuery({
    queryKey: adminMessageKeys.list,
    queryFn: ({ pageParam, signal }) =>
      fetchAdminMessagesPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0,
  });
}

export function useAdminMessageDetail(id: number | null) {
  return useQuery({
    queryKey: adminMessageKeys.detail(id),
    queryFn: ({ signal }) => {
      if (id === null) throw new Error("Choose a message to view.");
      return fetchAdminMessageDetail(id, signal);
    },
    enabled: id !== null,
    staleTime: 0,
  });
}

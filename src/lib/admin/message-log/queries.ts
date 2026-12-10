"use client";

import { useQuery } from "@tanstack/react-query";
import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { ApiError, http } from "@/lib/http/client";
import { cairoInstantRange } from "@/lib/admin/list-query";
import {
  isAdminMessageDetail,
  isAdminMessageLogPage,
  type AdminMessageDetail,
  type AdminMessageLogEntry,
} from "./types";

export const adminMessageKeys = {
  list: ["admin", "messages", "list"] as const,
  detail: (id: number | null) => ["admin", "messages", "detail", id] as const,
};

/** One page of the message log; the "period" filter becomes `from`/`to` instants. */
export async function fetchAdminMessagesPage(
  state: TableQueryState,
  signal?: AbortSignal,
): Promise<PageResult<AdminMessageLogEntry>> {
  const { period, ...filters } = state.filters;
  const response = await http.get<unknown>("/api/admin/messages", {
    params: pageParams({ ...state, filters }, cairoInstantRange(period)),
    signal,
  });

  if (!isAdminMessageLogPage(response.data)) {
    console.error("Admin messages page response did not match its contract.");
    throw new ApiError("The message log service returned an invalid page.", 502);
  }

  return response.data;
}

async function fetchAdminMessageDetail(
  id: number,
  signal?: AbortSignal,
): Promise<AdminMessageDetail> {
  const response = await http.get<unknown>(`/api/admin/messages/${id}`, { signal });
  const payload = response.data;

  if (!isAdminMessageDetail(payload) || payload.id !== id) {
    console.error("Admin message detail response did not match its contract.");
    throw new ApiError("The message detail service returned invalid information.", 502);
  }

  return payload;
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

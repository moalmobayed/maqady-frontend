"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  isAdminPaymentsPage,
  isAdminPaymentsSummary,
  type AdminPaymentsPage,
  type AdminPaymentsSummary,
} from "./types";

export const adminPaymentKeys = {
  list: ["admin", "payments"] as const,
  summary: ["admin", "payments", "summary"] as const,
};

function getErrorMessage(payload: unknown, fallback: string) {
  return typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof payload.message === "string"
    ? payload.message
    : fallback;
}

async function fetchAdminPaymentsPage(
  cursor: string | null,
  signal?: AbortSignal,
): Promise<AdminPaymentsPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  const response = await fetch(
    query ? `/api/admin/payments?${query}` : "/api/admin/payments",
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
    console.error("Admin payments page returned invalid JSON:", error);
    throw new Error("The payment service returned unreadable data.");
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(payload, "We couldn't load payments. Please try again."),
    );
  }
  if (!isAdminPaymentsPage(payload)) {
    console.error("Admin payments page did not match its contract.");
    throw new Error("The payment service returned incomplete information.");
  }

  return payload;
}

async function fetchAdminPaymentsSummary(
  signal?: AbortSignal,
): Promise<AdminPaymentsSummary> {
  const response = await fetch("/api/admin/payments/summary", {
    cache: "no-store",
    headers: { accept: "application/json" },
    signal,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin payments summary returned invalid JSON:", error);
    throw new Error("The payment summary service returned unreadable data.");
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(
        payload,
        "We couldn't load payment summaries. Please try again.",
      ),
    );
  }
  if (!isAdminPaymentsSummary(payload)) {
    console.error("Admin payments summary did not match its contract.");
    throw new Error("The payment summary service returned incomplete information.");
  }

  return payload;
}

export function useAdminPaymentsInfinite() {
  return useInfiniteQuery({
    queryKey: adminPaymentKeys.list,
    queryFn: ({ pageParam, signal }) =>
      fetchAdminPaymentsPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0,
  });
}

export function useAdminPaymentsSummary() {
  return useQuery({
    queryKey: adminPaymentKeys.summary,
    queryFn: ({ signal }) => fetchAdminPaymentsSummary(signal),
    staleTime: 0,
  });
}

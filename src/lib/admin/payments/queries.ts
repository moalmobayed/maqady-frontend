"use client";

import { useQuery } from "@tanstack/react-query";
import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { ApiError, http } from "@/lib/http/client";
import {
  isAdminPaymentsPage,
  isAdminPaymentsSummary,
  type AdminPayment,
  type AdminPaymentsSummary,
} from "./types";

export const adminPaymentKeys = {
  list: ["admin", "payments"] as const,
  table: ["admin", "payments", "table"] as const,
  summary: ["admin", "payments", "summary"] as const,
};

/**
 * GETs one of this app's payment routes with axios. A refusal arrives as an ApiError carrying
 * the route's `{ message }` (see http's interceptor); a 2xx answer is checked against its contract.
 */
async function getPaymentRoute<T>(
  path: string,
  isValid: (value: unknown) => value is T,
  labels: { unreadable: string; incomplete: string; log: string },
  options: { params?: Record<string, string | number>; signal?: AbortSignal } = {},
): Promise<T> {
  const { data: payload } = await http.get<unknown>(path, options);

  if (typeof payload === "string") {
    console.error(`${labels.log} returned invalid JSON.`);
    throw new ApiError(labels.unreadable, 502);
  }
  if (!isValid(payload)) {
    console.error(`${labels.log} did not match its contract.`);
    throw new ApiError(labels.incomplete, 502);
  }
  return payload;
}

/** One page of the payments table (page mode: page, pageSize, sort, order, and the filters). */
export async function fetchAdminPaymentsTablePage(
  state: TableQueryState,
  signal: AbortSignal,
): Promise<PageResult<AdminPayment>> {
  const page = await getPaymentRoute(
    "/api/admin/payments",
    isAdminPaymentsPage,
    {
      unreadable: "The payment service returned unreadable data.",
      incomplete: "The payment service returned incomplete information.",
      log: "Admin payments page",
    },
    { params: pageParams(state), signal },
  );
  return {
    items: page.items,
    total: page.total,
    page: state.page,
    pageSize: state.pageSize,
    totalPages: Math.max(1, Math.ceil(page.total / state.pageSize)),
  };
}

async function fetchAdminPaymentsSummary(
  signal?: AbortSignal,
): Promise<AdminPaymentsSummary> {
  return getPaymentRoute(
    "/api/admin/payments/summary",
    isAdminPaymentsSummary,
    {
      unreadable: "The payment summary service returned unreadable data.",
      incomplete: "The payment summary service returned incomplete information.",
      log: "Admin payments summary",
    },
    { signal },
  );
}

export function useAdminPaymentsSummary() {
  return useQuery({
    queryKey: adminPaymentKeys.summary,
    queryFn: ({ signal }) => fetchAdminPaymentsSummary(signal),
    staleTime: 0,
  });
}

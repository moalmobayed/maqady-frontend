"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { ApiError, http } from "@/lib/http/client";
import {
  isAdminCustomer,
  isAdminCustomerDeletion,
  isAdminCustomerDetail,
  isAdminCustomersPage,
  isAdminCustomerPasswordResetRequest,
  type AdminCustomer,
  type AdminCustomerDeletion,
  type AdminCustomerDetail,
  type AdminCustomerUpdatePayload,
  type AdminCustomerPasswordResetRequest,
} from "./types";

export const adminCustomerKeys = {
  list: ["admin", "customers"] as const,
  table: ["admin", "customers", "table"] as const,
  detail: (id: number | null) =>
    ["admin", "customers", "detail", id] as const,
};

async function requestAdminCustomer<T>(
  path: string,
  isValid: (value: unknown) => value is T,
  options: {
    method?: "GET" | "PATCH" | "POST" | "DELETE";
    params?: Record<string, string | number>;
    data?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  // Failures arrive as ApiError carrying the route's `{ message }` (see http's interceptor).
  const { data: payload } = await http.request<unknown>({
    url: path,
    method: options.method ?? "GET",
    params: options.params,
    data: options.data,
    headers: options.headers,
    signal: options.signal,
  });

  if (typeof payload === "string") {
    console.error("Admin customer response returned invalid JSON.");
    throw new ApiError("The customer service returned an unreadable response.", 502);
  }

  if (!isValid(payload)) {
    console.error("Admin customer response did not match its contract.");
    throw new ApiError("The customer service returned incomplete information.", 502);
  }

  return payload;
}

/** The API takes a search of 2+ characters; a single character searches nothing yet. */
export function searchable(state: TableQueryState): TableQueryState {
  return state.q.length >= 2 ? state : { ...state, q: "" };
}

/** One page of the customers table (page mode: page, pageSize, sort, order, q, status). */
export async function fetchAdminCustomersTablePage(
  state: TableQueryState,
  signal: AbortSignal,
): Promise<PageResult<AdminCustomer>> {
  const page = await requestAdminCustomer("/api/admin/customers", isAdminCustomersPage, {
    params: pageParams(searchable(state)),
    signal,
  });
  return {
    items: page.items,
    total: page.total,
    page: state.page,
    pageSize: state.pageSize,
    totalPages: Math.max(1, Math.ceil(page.total / state.pageSize)),
  };
}

async function fetchAdminCustomerDetail(
  id: number,
  signal?: AbortSignal,
): Promise<AdminCustomerDetail> {
  return requestAdminCustomer(
    `/api/admin/customers/${id}`,
    isAdminCustomerDetail,
    { signal },
  );
}

async function updateAdminCustomer({
  id,
  payload,
}: {
  id: number;
  payload: AdminCustomerUpdatePayload;
}): Promise<AdminCustomer> {
  return requestAdminCustomer(
    `/api/admin/customers/${id}`,
    isAdminCustomer,
    { method: "PATCH", data: payload },
  );
}

async function deleteAdminCustomer({
  id,
  idempotencyKey,
}: {
  id: number;
  idempotencyKey: string;
}): Promise<AdminCustomerDeletion> {
  return requestAdminCustomer(
    `/api/admin/customers/${id}`,
    isAdminCustomerDeletion,
    { method: "DELETE", headers: { "Idempotency-Key": idempotencyKey } },
  );
}

async function requestAdminCustomerPasswordReset({
  id,
  idempotencyKey,
}: {
  id: number;
  idempotencyKey: string;
}): Promise<AdminCustomerPasswordResetRequest> {
  return requestAdminCustomer(
    `/api/admin/customers/${id}/password-reset-requests`,
    isAdminCustomerPasswordResetRequest,
    { method: "POST", headers: { "Idempotency-Key": idempotencyKey } },
  );
}

export function useAdminCustomerDetail(id: number | null) {
  return useQuery({
    queryKey: adminCustomerKeys.detail(id),
    queryFn: ({ signal }) => {
      if (id === null) {
        throw new Error("A customer ID is required to load customer details.");
      }

      return fetchAdminCustomerDetail(id, signal);
    },
    enabled: id !== null,
    staleTime: 0,
  });
}

export function useUpdateAdminCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminCustomer,
    onSuccess: async (customer) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminCustomerKeys.table }),
        queryClient.invalidateQueries({
          queryKey: adminCustomerKeys.detail(customer.id),
        }),
      ]);
    },
  });
}

export function useDeleteAdminCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdminCustomer,
    onSuccess: async (_result, { id }) => {
      queryClient.removeQueries({
        queryKey: adminCustomerKeys.detail(id),
        exact: true,
      });
      await queryClient.invalidateQueries({
        queryKey: adminCustomerKeys.table,
      });
    },
  });
}

export function useRequestAdminCustomerPasswordReset() {
  return useMutation({
    mutationFn: requestAdminCustomerPasswordReset,
  });
}

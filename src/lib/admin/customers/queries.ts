"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import {
  isAdminCustomer,
  isAdminCustomerDeletion,
  isAdminCustomerDetail,
  isAdminCustomersPage,
  isAdminCustomerPasswordResetRequest,
  type AdminCustomer,
  type AdminCustomerDeletion,
  type AdminCustomerDetail,
  type AdminCustomersPage,
  type AdminCustomerUpdatePayload,
  type AdminCustomerPasswordResetRequest,
} from "./types";

export const adminCustomerKeys = {
  list: ["admin", "customers"] as const,
  detail: (id: number | null) =>
    ["admin", "customers", "detail", id] as const,
};

async function requestAdminCustomer<T>(
  path: string,
  isValid: (value: unknown) => value is T,
  signal?: AbortSignal,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("accept", "application/json");
  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers,
    signal,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin customer response returned invalid JSON:", error);
    throw new Error("The customer service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "We couldn't load customers. Please try again.";
    throw new Error(message);
  }

  if (!isValid(payload)) {
    console.error("Admin customer response did not match its contract.");
    throw new Error("The customer service returned incomplete information.");
  }

  return payload;
}

async function fetchAdminCustomersPage(
  cursor: string | null,
): Promise<AdminCustomersPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);

  const query = params.toString();
  const path = query ? `/api/admin/customers?${query}` : "/api/admin/customers";
  return requestAdminCustomer(path, isAdminCustomersPage);
}

async function fetchAdminCustomerDetail(
  id: number,
  signal?: AbortSignal,
): Promise<AdminCustomerDetail> {
  return requestAdminCustomer(
    `/api/admin/customers/${id}`,
    isAdminCustomerDetail,
    signal,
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
    undefined,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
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
    undefined,
    {
      method: "DELETE",
      headers: { "Idempotency-Key": idempotencyKey },
    },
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
    undefined,
    {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
    },
  );
}

export function useAdminCustomersInfinite() {
  return useInfiniteQuery({
    queryKey: adminCustomerKeys.list,
    // Keep the list request alive through Strict Mode's development-only remount,
    // so the remounted observer can reuse the same in-flight request.
    queryFn: ({ pageParam }) => fetchAdminCustomersPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0,
  });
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
        queryClient.invalidateQueries({ queryKey: adminCustomerKeys.list }),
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
      queryClient.setQueryData<InfiniteData<AdminCustomersPage>>(
        adminCustomerKeys.list,
        (current) => {
          if (!current?.pages.some((page) => page.items.some((item) => item.id === id))) {
            return current;
          }

          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              items: page.items.filter((item) => item.id !== id),
              total: Math.max(0, page.total - 1),
            })),
          };
        },
      );
      queryClient.removeQueries({
        queryKey: adminCustomerKeys.detail(id),
        exact: true,
      });
      await queryClient.invalidateQueries({
        queryKey: adminCustomerKeys.list,
      });
    },
  });
}

export function useRequestAdminCustomerPasswordReset() {
  return useMutation({
    mutationFn: requestAdminCustomerPasswordReset,
  });
}

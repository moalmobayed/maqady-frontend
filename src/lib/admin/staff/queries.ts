"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  isAdminStaff,
  isAdminStaffInvitation,
  isAdminStaffPage,
  type AdminStaff,
  type AdminStaffCreatePayload,
  type AdminStaffInvitation,
  type AdminStaffPage,
  type AdminStaffUpdatePayload,
} from "./types";

export const adminStaffKeys = {
  list: ["admin", "staff", "list"] as const,
};

function getErrorMessage(value: unknown, fallback: string) {
  return typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
    ? value.message
    : fallback;
}

async function requestAdminStaff<T>(
  path: string,
  isValid: (value: unknown) => value is T,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("accept", "application/json");

  const response = await fetch(path, {
    ...init,
    cache: "no-store",
    headers,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin staff response returned invalid JSON:", error);
    throw new Error("The staff service returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(
        payload,
        "The staff service couldn't complete this request. Please try again.",
      ),
    );
  }
  if (!isValid(payload)) {
    console.error("Admin staff response did not match its contract.");
    throw new Error("The staff service returned incomplete information.");
  }

  return payload;
}

async function fetchAdminStaffPage(
  cursor: string | null,
  signal?: AbortSignal,
): Promise<AdminStaffPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);
  const query = params.toString();
  const path = query ? `/api/admin/staff?${query}` : "/api/admin/staff";

  return requestAdminStaff(path, isAdminStaffPage, { signal });
}

async function createAdminStaff(
  variables: {
    payload: AdminStaffCreatePayload;
    idempotencyKey: string;
  },
): Promise<AdminStaff> {
  return requestAdminStaff(
    "/api/admin/staff",
    isAdminStaff,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "Idempotency-Key": variables.idempotencyKey,
      },
      body: JSON.stringify(variables.payload),
    },
  );
}

async function updateAdminStaff({
  id,
  payload,
}: {
  id: number;
  payload: AdminStaffUpdatePayload;
}): Promise<AdminStaff> {
  return requestAdminStaff(
    `/api/admin/staff/${id}`,
    isAdminStaff,
    {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
}

async function resendAdminStaffInvitation(
  id: number,
): Promise<AdminStaffInvitation> {
  return requestAdminStaff(
    `/api/admin/staff/${id}/invitations`,
    isAdminStaffInvitation,
    { method: "POST" },
  );
}

export function useAdminStaffInfinite() {
  return useInfiniteQuery({
    queryKey: adminStaffKeys.list,
    queryFn: ({ pageParam, signal }) =>
      fetchAdminStaffPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0,
  });
}

export function useCreateAdminStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdminStaff,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminStaffKeys.list }),
  });
}

export function useUpdateAdminStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateAdminStaff,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminStaffKeys.list }),
  });
}

export function useResendAdminStaffInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resendAdminStaffInvitation,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminStaffKeys.list }),
  });
}

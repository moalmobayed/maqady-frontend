"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { ApiError, http } from "@/lib/http/client";
import {
  isAdminStaff,
  isAdminStaffInvitation,
  isAdminStaffPage,
  type AdminStaff,
  type AdminStaffCreatePayload,
  type AdminStaffInvitation,
  type AdminStaffUpdatePayload,
} from "./types";

export const adminStaffKeys = {
  list: ["admin", "staff", "list"] as const,
  options: ["admin", "staff", "options"] as const,
};

/** Checks a staff answer against its contract; errors are ApiErrors from `http`. */
function expect<T>(payload: unknown, isValid: (value: unknown) => value is T): T {
  if (!isValid(payload)) {
    console.error("Admin staff response did not match its contract.");
    throw new ApiError("The staff service returned incomplete information.", 502);
  }
  return payload;
}

/** One page of the staff directory for the table's page, sort and filters. */
export async function fetchAdminStaffPage(
  state: TableQueryState,
  signal?: AbortSignal,
): Promise<PageResult<AdminStaff>> {
  const response = await http.get<unknown>("/api/admin/staff", { params: pageParams(state), signal });
  return expect(response.data, isAdminStaffPage);
}

async function createAdminStaff(
  variables: {
    payload: AdminStaffCreatePayload;
    idempotencyKey: string;
  },
): Promise<AdminStaff> {
  const response = await http.post<unknown>("/api/admin/staff", variables.payload, {
    headers: { "Idempotency-Key": variables.idempotencyKey },
  });
  return expect(response.data, isAdminStaff);
}

async function updateAdminStaff({
  id,
  payload,
}: {
  id: number;
  payload: AdminStaffUpdatePayload;
}): Promise<AdminStaff> {
  const response = await http.patch<unknown>(`/api/admin/staff/${id}`, payload);
  return expect(response.data, isAdminStaff);
}

async function resendAdminStaffInvitation(
  id: number,
): Promise<AdminStaffInvitation> {
  const response = await http.post<unknown>(`/api/admin/staff/${id}/invitations`);
  return expect(response.data, isAdminStaffInvitation);
}

/** Every staff member by name (first 100), for "filter by staff member" selects. */
export function useAdminStaffOptions() {
  return useQuery({
    queryKey: adminStaffKeys.options,
    queryFn: ({ signal }) =>
      fetchAdminStaffPage(
        { page: 1, pageSize: 100, sort: "name", order: "asc", q: "", filters: {} },
        signal,
      ),
    select: (page) => page.items.map((member) => ({ value: String(member.id), label: member.fullName })),
    staleTime: 5 * 60_000,
  });
}

function useInvalidateStaff() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminStaffKeys.list }),
      queryClient.invalidateQueries({ queryKey: adminStaffKeys.options }),
    ]);
}

export function useCreateAdminStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: createAdminStaff,
    onSuccess: invalidate,
  });
}

export function useUpdateAdminStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: updateAdminStaff,
    onSuccess: invalidate,
  });
}

export function useResendAdminStaffInvitation() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: resendAdminStaffInvitation,
    onSuccess: invalidate,
  });
}

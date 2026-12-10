"use client";

import {
  LoaderCircle,
  Plus,
  RotateCw,
  Search,
  Users,
} from "@/components/ui/icons";
import { useDeferredValue, useMemo, useState } from "react";
import { AdminStaffForm } from "@/components/admin/staff/admin-staff-form";
import { AdminStaffSkeleton } from "@/components/admin/staff/admin-staff-skeleton";
import { AdminStaffTable } from "@/components/admin/staff/admin-staff-table";
import { AdminPanel } from "@/components/admin/admin-panel";
import { useToast } from "@/components/ui/toast-provider";
import {
  useAdminStaffInfinite,
  useCreateAdminStaff,
  useResendAdminStaffInvitation,
  useUpdateAdminStaff,
} from "@/lib/admin/staff/queries";
import type {
  AdminStaff,
  AdminStaffCreatePayload,
  AdminStaffStatus,
  AdminStaffUpdatePayload,
} from "@/lib/admin/staff/types";

type StatusFilter = "all" | AdminStaffStatus;

const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "deactivated", label: "Deactivated" },
];

function formatInvitationExpiry(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    hour12: true,
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function AdminStaffPage() {
  const query = useAdminStaffInfinite();
  const createMutation = useCreateAdminStaff();
  const updateMutation = useUpdateAdminStaff();
  const invitationMutation = useResendAdminStaffInvitation();
  const showToast = useToast();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());
  const [formOpen, setFormOpen] = useState(false);
  const [staffToEdit, setStaffToEdit] = useState<AdminStaff | null>(null);

  const staff = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const filteredStaff = useMemo(
    () =>
      staff.filter((member) => {
        const matchesStatus =
          statusFilter === "all" || member.status === statusFilter;
        const matchesSearch =
          !deferredSearch ||
          member.fullName.toLowerCase().includes(deferredSearch) ||
          member.email.toLowerCase().includes(deferredSearch);
        return matchesStatus && matchesSearch;
      }),
    [deferredSearch, staff, statusFilter],
  );

  if (query.isPending) {
    return <AdminStaffSkeleton />;
  }

  if (!query.data) {
    return (
      <div className="mx-auto max-w-xl border border-rose-400/20 bg-rose-400/[0.05] p-6 text-center">
        <p role="alert" className="text-sm text-rose-200">
          {query.error instanceof Error
            ? query.error.message
            : "We couldn't load staff. Please try again."}
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="mt-4 inline-flex min-h-9 items-center gap-2 border border-white/15 px-4 py-2 text-sm text-stone-100 hover:border-white/30"
        >
          <RotateCw aria-hidden="true" className="size-3.5" />
          Try again
        </button>
      </div>
    );
  }

  const total = query.data.pages[0]?.total ?? 0;

  async function submitStaffForm(
    payload: AdminStaffCreatePayload | AdminStaffUpdatePayload,
    idempotencyKey?: string,
  ) {
    if (staffToEdit) {
      if (!("status" in payload)) {
        throw new Error("Provide a role and access status.");
      }

      const updatedStaff = await updateMutation.mutateAsync({
        id: staffToEdit.id,
        payload,
      });
      showToast({
        title: "Staff member updated",
        message: `${updatedStaff.fullName}'s role and access have been updated.`,
        variant: "success",
      });
    } else {
      if (!("email" in payload)) {
        throw new Error("Provide a name, email, and role.");
      }
      if (!idempotencyKey) {
        throw new Error("The staff invitation request key is missing.");
      }

      const invitedStaff = await createMutation.mutateAsync({
        payload,
        idempotencyKey,
      });
      showToast({
        title: "Invitation created",
        message: `An invitation was sent to ${invitedStaff.email}.`,
        variant: "success",
      });
    }

    setFormOpen(false);
    setStaffToEdit(null);
  }

  async function resendInvitation(member: AdminStaff) {
    try {
      const invitation = await invitationMutation.mutateAsync(member.id);
      showToast({
        title: "Invitation resent",
        message: `The invitation expires ${formatInvitationExpiry(invitation.expiresAt)} Cairo time.`,
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Invitation could not be resent",
        message:
          error instanceof Error
            ? error.message
            : "Please try again in a moment.",
        variant: "error",
      });
    }
  }

  function openInviteForm() {
    setStaffToEdit(null);
    setFormOpen(true);
  }

  function openEditForm(member: AdminStaff) {
    setStaffToEdit(member);
    setFormOpen(true);
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
            Team &amp; logs
          </p>
          <h1 className="font-cinema-display mt-2 text-4xl font-bold uppercase tracking-wide text-stone-100 sm:text-5xl">
            Staff
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-400">
            Manage staff access, roles, and invitations.
          </p>
        </div>
        <button
          type="button"
          onClick={openInviteForm}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start bg-orange-500 px-4 text-sm font-semibold text-[#100e0d] hover:bg-orange-400 sm:self-auto"
        >
          <Plus aria-hidden="true" className="size-4" />
          Invite staff
        </button>
      </header>

      <AdminPanel
        title="Staff directory"
        aside={
          <span className="inline-flex items-center gap-1.5 text-xs text-stone-400">
            <Users aria-hidden="true" className="size-3.5" />
            {total.toLocaleString("en-GB")} total
          </span>
        }
      >
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex min-h-9 w-full items-center gap-2 border border-white/[0.1] bg-[#100e0d] px-3 text-stone-400 lg:max-w-sm">
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search name or email"
              aria-label="Search loaded staff"
              className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
            />
          </label>

          <div
            role="group"
            aria-label="Filter by staff status"
            className="flex flex-wrap gap-1"
          >
            {statusFilters.map(({ value, label }) => {
              const isSelected = statusFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(value)}
                  className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-xs ${
                    isSelected
                      ? "border-stone-100 bg-stone-100 font-semibold text-[#100e0d]"
                      : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredStaff.length ? (
          <AdminStaffTable
            staff={filteredStaff}
            onEdit={openEditForm}
            onResendInvitation={resendInvitation}
            isResending={invitationMutation.isPending}
            resendingStaffId={invitationMutation.variables}
          />
        ) : (
          <div className="border border-white/[0.06] bg-[#100e0d] px-5 py-12 text-center">
            {total === 0 ? (
              <>
                <Users
                  aria-hidden="true"
                  className="mx-auto size-6 text-stone-500"
                />
                <p className="mt-3 text-sm font-medium text-stone-200">
                  No staff members yet
                </p>
                <p className="mt-1 text-sm text-stone-400">
                  Invite a staff member to get started.
                </p>
                <button
                  type="button"
                  onClick={openInviteForm}
                  className="mt-4 border border-white/[0.14] px-4 py-2 text-sm text-stone-200 hover:border-orange-400/50 hover:text-white"
                >
                  Invite staff
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-stone-200">
                  No matching staff
                </p>
                <p className="mt-1 text-sm text-stone-400">
                  Try another name, email, or status filter.
                </p>
              </>
            )}
          </div>
        )}

        {query.isFetchNextPageError && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-rose-400/20 bg-rose-400/[0.05] p-3"
          >
            <p className="text-sm text-rose-200">
              {query.error instanceof Error
                ? query.error.message
                : "We couldn't load more staff."}
            </p>
            <button
              type="button"
              onClick={() => void query.fetchNextPage()}
              className="inline-flex min-h-8 items-center gap-2 border border-white/[0.14] px-3 text-xs text-stone-200 hover:border-white/30"
            >
              <RotateCw aria-hidden="true" className="size-3" />
              Retry
            </button>
          </div>
        )}

        {query.hasNextPage && (
          <div className="mt-5 flex justify-center border-t border-white/[0.06] pt-4">
            <button
              type="button"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
              className="inline-flex min-h-10 items-center gap-2 border border-white/[0.14] bg-[#100e0d] px-4 text-sm text-stone-200 hover:border-orange-400/50 hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              {query.isFetchingNextPage ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : null}
              {query.isFetchingNextPage ? "Loading staff" : "Load more"}
            </button>
          </div>
        )}
      </AdminPanel>

      <AdminStaffForm
        key={`${formOpen ? "open" : "closed"}-${staffToEdit?.id ?? "new"}`}
        open={formOpen}
        staff={staffToEdit}
        pending={createMutation.isPending || updateMutation.isPending}
        onClose={() => {
          setFormOpen(false);
          setStaffToEdit(null);
        }}
        onSubmit={submitStaffForm}
      />
    </div>
  );
}

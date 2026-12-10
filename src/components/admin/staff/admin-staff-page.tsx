"use client";

import { Plus, Users } from "@/components/ui/icons";
import { useState } from "react";
import { AdminStaffForm } from "@/components/admin/staff/admin-staff-form";
import {
  roleLabels,
  staffColumns,
  statusLabels,
} from "@/components/admin/staff/admin-staff-table";
import { AdminPanel } from "@/components/admin/admin-panel";
import {
  DataTable,
  useTableQuery,
  type DataTableToolbar,
} from "@/components/ui/data-table";
import { useToast } from "@/components/ui/toast-provider";
import {
  adminStaffKeys,
  fetchAdminStaffPage,
  useCreateAdminStaff,
  useResendAdminStaffInvitation,
  useUpdateAdminStaff,
} from "@/lib/admin/staff/queries";
import type {
  AdminStaff,
  AdminStaffCreatePayload,
  AdminStaffUpdatePayload,
} from "@/lib/admin/staff/types";

const toolbar: DataTableToolbar = {
  filters: [
    {
      id: "role",
      label: "Role",
      options: Object.entries(roleLabels).map(([value, label]) => ({ value, label })),
    },
    {
      id: "status",
      label: "Status",
      options: Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
    },
  ],
  sortOptions: [
    { value: "createdAt", label: "Date added" },
    { value: "name", label: "Name" },
    { value: "email", label: "Email" },
    { value: "role", label: "Role" },
    { value: "status", label: "Status" },
    { value: "lastSignInAt", label: "Last sign-in" },
  ],
};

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
  const table = useTableQuery({
    queryKey: adminStaffKeys.list,
    fetchPage: fetchAdminStaffPage,
  });
  const createMutation = useCreateAdminStaff();
  const updateMutation = useUpdateAdminStaff();
  const invitationMutation = useResendAdminStaffInvitation();
  const showToast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [staffToEdit, setStaffToEdit] = useState<AdminStaff | null>(null);
  const hasFilters = Object.values(table.state.filters).some(Boolean);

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
            {table.total.toLocaleString("en-GB")} total
          </span>
        }
      >
        <DataTable
          caption="Staff members"
          storageKey="admin-staff"
          columns={staffColumns({
            onEdit: openEditForm,
            onResendInvitation: (member) => void resendInvitation(member),
            isResending: invitationMutation.isPending,
            resendingStaffId: invitationMutation.variables,
          })}
          rows={table.rows}
          total={table.total}
          pageCount={table.pageCount}
          state={table.state}
          onStateChange={table.setState}
          toolbar={toolbar}
          isLoading={table.isLoading}
          isFetching={table.isFetching}
          error={table.error}
          onRetry={table.refetch}
          getRowId={(member) => String(member.id)}
          emptyMessage={
            hasFilters ? (
              <>
                <span className="block font-medium text-stone-200">No matching staff</span>
                <span className="mt-1 block">Try another role or status filter.</span>
              </>
            ) : (
              <>
                <Users aria-hidden="true" className="mx-auto size-6 text-stone-500" />
                <span className="mt-3 block font-medium text-stone-200">No staff members yet</span>
                <span className="mt-1 block">Invite a staff member to get started.</span>
                <button
                  type="button"
                  onClick={openInviteForm}
                  className="mt-4 border border-white/[0.14] px-4 py-2 text-sm text-stone-200 hover:border-orange-400/50 hover:text-white"
                >
                  Invite staff
                </button>
              </>
            )
          }
        />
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

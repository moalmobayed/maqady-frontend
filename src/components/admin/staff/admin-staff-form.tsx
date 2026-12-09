"use client";

import {
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Modal } from "@/components/ui/modal";
import type {
  AdminStaff,
  AdminStaffCreatePayload,
  AdminStaffRole,
  AdminStaffStatus,
  AdminStaffUpdatePayload,
} from "@/lib/admin/staff/types";
import {
  isAdminStaffRole,
  isAdminStaffStatus,
} from "@/lib/admin/staff/types";

const inputClassName =
  "min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-orange-400/70 disabled:cursor-not-allowed disabled:opacity-60";

function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-stone-300">
        {label}
      </span>
      {children}
    </label>
  );
}

export function AdminStaffForm({
  open,
  staff,
  pending,
  onClose,
  onSubmit,
}: {
  open: boolean;
  staff: AdminStaff | null;
  pending: boolean;
  onClose: () => void;
  onSubmit: (
    payload: AdminStaffCreatePayload | AdminStaffUpdatePayload,
    idempotencyKey?: string,
  ) => Promise<void>;
}) {
  const [fullName, setFullName] = useState(staff?.fullName ?? "");
  const [email, setEmail] = useState(staff?.email ?? "");
  const [role, setRole] = useState<AdminStaffRole>(
    staff?.role ?? "box_office",
  );
  const [status, setStatus] = useState<AdminStaffStatus>(
    staff?.status ?? "active",
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmDeactivationOpen, setConfirmDeactivationOpen] = useState(false);
  const submissionInProgress = useRef(false);
  const createIdempotencyKey = useRef<string | null>(null);

  async function save() {
    if (submissionInProgress.current || pending) return;
    submissionInProgress.current = true;
    setError(null);

    try {
      if (staff) {
        await onSubmit({ role, status });
      } else {
        const idempotencyKey =
          createIdempotencyKey.current ?? crypto.randomUUID();
        createIdempotencyKey.current = idempotencyKey;
        await onSubmit({ fullName, email, role }, idempotencyKey);
        createIdempotencyKey.current = null;
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We couldn't save this staff member. Please try again.",
      );
    } finally {
      submissionInProgress.current = false;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      staff &&
      staff.status !== "deactivated" &&
      status === "deactivated"
    ) {
      setConfirmDeactivationOpen(true);
      return;
    }

    void save();
  }

  const isEditing = staff !== null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit staff member" : "Invite staff"}
      description={
        isEditing
          ? "Update this staff member's role or access status."
          : "Create a staff account and send an invitation."
      }
      size="md"
      variant="admin-form"
    >
      <form onSubmit={submit} className="space-y-4 p-5 sm:p-6">
        {isEditing ? (
          <div className="border border-white/[0.08] bg-[#100e0d] p-3">
            <p className="text-sm font-medium text-stone-100">{staff.fullName}</p>
            <p className="mt-1 break-all text-xs text-stone-400">{staff.email}</p>
          </div>
        ) : (
          <>
            <FormField label="Full name">
              <input
                type="text"
                name="fullName"
                autoComplete="name"
                required
                maxLength={120}
                value={fullName}
                onChange={(event) => {
                  createIdempotencyKey.current = null;
                  setFullName(event.currentTarget.value);
                }}
                className={inputClassName}
                placeholder="Mona Adel"
              />
            </FormField>
            <FormField label="Email address">
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => {
                  createIdempotencyKey.current = null;
                  setEmail(event.currentTarget.value);
                }}
                className={inputClassName}
                placeholder="name@example.com"
              />
            </FormField>
          </>
        )}

        <FormField label="Role">
          <select
            name="role"
            value={role}
            onChange={(event) => {
              const nextRole = event.currentTarget.value;
              if (isAdminStaffRole(nextRole)) {
                if (!staff) createIdempotencyKey.current = null;
                setRole(nextRole);
              }
            }}
            className={inputClassName}
          >
            <option value="admin">Admin</option>
            <option value="box_office">Box office</option>
          </select>
        </FormField>

        {isEditing && (
          <FormField label="Access status">
            <select
              name="status"
              value={status}
              onChange={(event) => {
                const nextStatus = event.currentTarget.value;
                if (isAdminStaffStatus(nextStatus)) setStatus(nextStatus);
              }}
              className={inputClassName}
            >
              {staff.status === "invited" && (
                <option value="invited">Invited</option>
              )}
              <option value="active">Active</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </FormField>
        )}

        {error && (
          <p role="alert" className="border border-rose-400/20 bg-rose-400/[0.05] p-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse justify-end gap-3 border-t border-white/[0.08] pt-4 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="min-h-10 border border-white/[0.14] px-4 text-sm text-stone-200 hover:border-white/30 disabled:cursor-wait disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="min-h-10 bg-orange-500 px-4 text-sm font-semibold text-[#100e0d] hover:bg-orange-400 disabled:cursor-wait disabled:opacity-60"
          >
            {pending
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Send invitation"}
          </button>
        </div>
      </form>
      <ConfirmationDialog
        open={confirmDeactivationOpen}
        onClose={() => setConfirmDeactivationOpen(false)}
        onConfirm={() => {
          setConfirmDeactivationOpen(false);
          void save();
        }}
        title="Deactivate staff access?"
        description={`This will deactivate ${staff?.fullName ?? "this staff member"}'s account and remove their access.`}
        confirmLabel="Deactivate"
        intent="danger"
        pending={pending}
      />
    </Modal>
  );
}

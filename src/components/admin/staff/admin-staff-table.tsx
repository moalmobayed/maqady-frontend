import type { ColumnDef } from "@tanstack/react-table";
import { MailPlus, Pencil } from "@/components/ui/icons";
import type { DataTableColumnMeta } from "@/components/ui/data-table";
import type { AdminStaff } from "@/lib/admin/staff/types";

export const roleLabels = {
  admin: "Admin",
  box_office: "Box office",
} as const;

const statusStyles = {
  active: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
  invited: "border-amber-400/20 bg-amber-400/[0.08] text-amber-200",
  deactivated: "border-white/[0.1] bg-white/[0.04] text-stone-400",
} as const;

export const statusLabels = {
  active: "Active",
  invited: "Invited",
  deactivated: "Deactivated",
} as const;

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function formatStaffDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

function formatStaffSignIn(value: string | null) {
  if (!value) return "Never";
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

type Column = ColumnDef<AdminStaff> & { meta?: DataTableColumnMeta };

/** The staff directory's columns, for DataTable; the actions call back into the page. */
export function staffColumns({
  onEdit,
  onResendInvitation,
  isResending,
  resendingStaffId,
}: {
  onEdit: (staff: AdminStaff) => void;
  onResendInvitation: (staff: AdminStaff) => void;
  isResending: boolean;
  resendingStaffId?: number;
}): Column[] {
  return [
    {
      id: "name",
      header: "Staff member",
      meta: { sortKey: "name", alwaysVisible: true },
      cell: ({ row: { original: member } }) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.14] bg-[#191715] text-[10px] font-semibold text-stone-200">
            {initials(member.fullName)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-stone-100">
              {member.fullName}
            </p>
            <p className="mt-0.5 truncate text-xs text-stone-400">
              {member.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "role",
      header: "Role",
      meta: { sortKey: "role" },
      cell: ({ row: { original: member } }) => (
        <span className="inline-flex border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-xs text-stone-300">
          {roleLabels[member.role]}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      meta: { sortKey: "status" },
      cell: ({ row: { original: member } }) => (
        <span
          className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[10px] font-medium ${statusStyles[member.status]}`}
        >
          <span
            aria-hidden="true"
            className="size-1 rounded-full bg-current"
          />
          {statusLabels[member.status]}
        </span>
      ),
    },
    {
      id: "lastSignInAt",
      header: "Last sign-in",
      meta: { sortKey: "lastSignInAt", className: "whitespace-nowrap text-xs" },
      cell: ({ row: { original: member } }) => (
        <span className="text-stone-400">{formatStaffSignIn(member.lastSignInAt)}</span>
      ),
    },
    {
      id: "createdAt",
      header: "Added",
      meta: { sortKey: "createdAt", className: "whitespace-nowrap text-xs" },
      cell: ({ row: { original: member } }) => (
        <span className="text-stone-400">{formatStaffDate(member.createdAt)}</span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-right">Actions</span>,
      meta: { label: "Actions", alwaysVisible: true },
      cell: ({ row: { original: member } }) => (
        <>
          <div className="flex justify-end gap-2">
            {member.status === "invited" && (
              <button
                type="button"
                disabled={isResending}
                aria-label={`Resend invitation to ${member.fullName}`}
                title="Resend invitation"
                onClick={() => onResendInvitation(member)}
                className="inline-flex size-8 items-center justify-center border border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-orange-400/40 hover:text-orange-200 disabled:cursor-wait disabled:opacity-50"
              >
                <MailPlus aria-hidden="true" className="size-4" />
              </button>
            )}
            <button
              type="button"
              aria-label={`Edit ${member.fullName}`}
              title="Edit staff member"
              onClick={() => onEdit(member)}
              className="inline-flex size-8 items-center justify-center border border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30 hover:text-white"
            >
              <Pencil aria-hidden="true" className="size-4" />
            </button>
          </div>
          {isResending && resendingStaffId === member.id && (
            <span className="sr-only" role="status">
              Resending invitation to {member.fullName}
            </span>
          )}
        </>
      ),
    },
  ];
}

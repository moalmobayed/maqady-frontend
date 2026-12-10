import { MailPlus, Pencil } from "@/components/ui/icons";
import type { AdminStaff } from "@/lib/admin/staff/types";

const roleLabels = {
  admin: "Admin",
  box_office: "Box office",
} as const;

const statusStyles = {
  active: "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300",
  invited: "border-amber-400/20 bg-amber-400/[0.08] text-amber-200",
  deactivated: "border-white/[0.1] bg-white/[0.04] text-stone-400",
} as const;

const statusLabels = {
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

export function AdminStaffTable({
  staff,
  onEdit,
  onResendInvitation,
  isResending,
  resendingStaffId,
}: {
  staff: readonly AdminStaff[];
  onEdit: (staff: AdminStaff) => void;
  onResendInvitation: (staff: AdminStaff) => void;
  isResending: boolean;
  resendingStaffId?: number;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="admin-data-table w-full min-w-[880px] text-left">
        <thead>
          <tr className="border-b border-white/[0.08] bg-[#100e0d] text-[10px] font-medium uppercase tracking-[0.15em] text-stone-400">
            <th scope="col" className="px-4 py-3 font-medium">
              Staff member
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Role
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Last sign-in
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Added
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {staff.map((member) => (
            <tr
              key={member.id}
              className="border-b border-white/[0.06] text-sm text-stone-300 last:border-b-0 hover:bg-white/[0.02]"
            >
              <td className="px-4 py-3.5">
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
              </td>
              <td className="px-4 py-3.5">
                <span className="inline-flex border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-xs text-stone-300">
                  {roleLabels[member.role]}
                </span>
              </td>
              <td className="px-4 py-3.5">
                <span
                  className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[10px] font-medium ${statusStyles[member.status]}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-1 rounded-full bg-current"
                  />
                  {statusLabels[member.status]}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-stone-400">
                {formatStaffSignIn(member.lastSignInAt)}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-stone-400">
                {formatStaffDate(member.createdAt)}
              </td>
              <td className="px-4 py-3.5">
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

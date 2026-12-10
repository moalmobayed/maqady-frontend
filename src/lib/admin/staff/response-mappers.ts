import type {
  AdminStaff,
  AdminStaffInvitation,
  AdminStaffPage,
} from "./types";

export function toAdminStaffRecord(staff: AdminStaff): AdminStaff {
  return {
    id: staff.id,
    fullName: staff.fullName,
    email: staff.email,
    role: staff.role,
    status: staff.status,
    lastSignInAt: staff.lastSignInAt,
    createdAt: staff.createdAt,
  };
}

export function toAdminStaffPage(page: AdminStaffPage): AdminStaffPage {
  return {
    items: page.items.map(toAdminStaffRecord),
    nextCursor: page.nextCursor,
    total: page.total,
    page: page.page,
    pageSize: page.pageSize,
    totalPages: page.totalPages,
  };
}

export function toAdminStaffInvitation(
  invitation: AdminStaffInvitation,
): AdminStaffInvitation {
  return {
    staffUserId: invitation.staffUserId,
    expiresAt: invitation.expiresAt,
  };
}

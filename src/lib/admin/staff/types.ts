export type AdminStaffRole = "admin" | "box_office";
export type AdminStaffStatus = "active" | "invited" | "deactivated";

export type AdminStaff = {
  id: number;
  fullName: string;
  email: string;
  role: AdminStaffRole;
  status: AdminStaffStatus;
  lastSignInAt: string | null;
  createdAt: string;
};

export type AdminStaffPage = {
  items: AdminStaff[];
  nextCursor: string | null;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AdminStaffCreatePayload = {
  fullName: string;
  email: string;
  role: AdminStaffRole;
};

export type AdminStaffUpdatePayload = {
  role: AdminStaffRole;
  status: AdminStaffStatus;
};

export type AdminStaffInvitation = {
  staffUserId: number;
  expiresAt: string;
};

export type AdminStaffApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveId(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function isDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function isAdminStaffRole(value: unknown): value is AdminStaffRole {
  return value === "admin" || value === "box_office";
}

export function isAdminStaffStatus(
  value: unknown,
): value is AdminStaffStatus {
  return (
    value === "active" || value === "invited" || value === "deactivated"
  );
}

export function isAdminStaff(value: unknown): value is AdminStaff {
  return (
    isRecord(value) &&
    isPositiveId(value.id) &&
    typeof value.fullName === "string" &&
    !!value.fullName.trim() &&
    typeof value.email === "string" &&
    !!value.email.trim() &&
    isAdminStaffRole(value.role) &&
    isAdminStaffStatus(value.status) &&
    (value.lastSignInAt === null || isDate(value.lastSignInAt)) &&
    isDate(value.createdAt)
  );
}

export function isAdminStaffPage(value: unknown): value is AdminStaffPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isAdminStaff) &&
    (value.nextCursor === null ||
      (typeof value.nextCursor === "string" &&
        Boolean(value.nextCursor.trim()))) &&
    [value.total, value.page, value.pageSize, value.totalPages].every(
      (count) =>
        typeof count === "number" && Number.isSafeInteger(count) && count >= 0,
    )
  );
}

export function isAdminStaffInvitation(
  value: unknown,
): value is AdminStaffInvitation {
  return (
    isRecord(value) &&
    isPositiveId(value.staffUserId) &&
    isDate(value.expiresAt)
  );
}

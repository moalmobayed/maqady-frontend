import {
  isAdminStaffRole,
  isAdminStaffStatus,
  type AdminStaffCreatePayload,
  type AdminStaffUpdatePayload,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidEmail(value: string) {
  return (
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

export function parseAdminStaffCreatePayload(
  value: unknown,
): AdminStaffCreatePayload | null {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 3 ||
    !Object.hasOwn(value, "fullName") ||
    !Object.hasOwn(value, "email") ||
    !Object.hasOwn(value, "role") ||
    typeof value.fullName !== "string" ||
    typeof value.email !== "string" ||
    !isAdminStaffRole(value.role)
  ) {
    return null;
  }

  const fullName = value.fullName.trim();
  const email = value.email.trim();
  if (!fullName || fullName.length > 120 || !isValidEmail(email)) {
    return null;
  }

  return { fullName, email, role: value.role };
}

export function parseAdminStaffUpdatePayload(
  value: unknown,
): AdminStaffUpdatePayload | null {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 2 ||
    !Object.hasOwn(value, "role") ||
    !Object.hasOwn(value, "status") ||
    !isAdminStaffRole(value.role) ||
    !isAdminStaffStatus(value.status)
  ) {
    return null;
  }

  return { role: value.role, status: value.status };
}

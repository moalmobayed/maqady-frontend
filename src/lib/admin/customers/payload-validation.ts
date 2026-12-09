import {
  type AdminCustomerUpdatePayload,
  type AdminCustomerStatus,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAdminCustomerStatus(value: unknown): value is AdminCustomerStatus {
  return value === "active" || value === "blocked";
}

function isValidEmail(value: string) {
  return (
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

export function parseAdminCustomerUpdatePayload(
  value: unknown,
): AdminCustomerUpdatePayload | null {
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 4 ||
    !Object.hasOwn(value, "fullName") ||
    !Object.hasOwn(value, "email") ||
    !Object.hasOwn(value, "phone") ||
    !Object.hasOwn(value, "status") ||
    typeof value.fullName !== "string" ||
    typeof value.email !== "string" ||
    !(value.phone === null || typeof value.phone === "string") ||
    !isAdminCustomerStatus(value.status)
  ) {
    return null;
  }

  const fullName = value.fullName.trim();
  const email = value.email.trim();
  const phone =
    typeof value.phone === "string" ? value.phone.trim() || null : null;

  if (
    !fullName ||
    fullName.length > 120 ||
    !isValidEmail(email) ||
    (phone !== null && phone.length > 32)
  ) {
    return null;
  }

  return {
    fullName,
    email,
    phone,
    status: value.status,
  };
}

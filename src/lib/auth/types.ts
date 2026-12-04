import { isSessionTokens, type SessionTokens } from "./session-tokens";

export type AuthCustomer = {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  memberSince: string;
};

export type AuthStaff = {
  id: number;
  fullName: string;
  email: string;
  role: string;
};

/** A sign-in or registration: the token pair and who signed in. */
export type AuthSession = SessionTokens &
  (
    | { kind: "customer"; customer: AuthCustomer; staff: null }
    | { kind: "staff"; customer: null; staff: AuthStaff }
  );

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDateString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function isAuthCustomer(value: unknown): value is AuthCustomer {
  if (!isRecord(value)) return false;

  return (
    Number.isSafeInteger(value.id) &&
    typeof value.fullName === "string" &&
    value.fullName.trim().length > 0 &&
    typeof value.email === "string" &&
    value.email.trim().length > 0 &&
    (typeof value.phone === "string" || value.phone === null) &&
    typeof value.emailVerified === "boolean" &&
    (value.emailVerifiedAt === null || isDateString(value.emailVerifiedAt)) &&
    isDateString(value.memberSince)
  );
}

export function isAuthStaff(value: unknown): value is AuthStaff {
  if (!isRecord(value)) return false;

  return (
    Number.isSafeInteger(value.id) &&
    typeof value.fullName === "string" &&
    typeof value.email === "string" &&
    typeof value.role === "string"
  );
}

/**
 * The backend's sign-in answer (`kind` with `customer` or `staff`), or a registration's, which
 * has only `customer` and is always a customer.
 */
export function toAuthSession(value: unknown): AuthSession | null {
  if (!isRecord(value) || !isSessionTokens(value)) return null;
  const record: Record<string, unknown> = value;
  const tokens = {
    accessToken: value.accessToken,
    accessTokenExpiresAt: value.accessTokenExpiresAt,
    refreshToken: value.refreshToken,
    refreshTokenExpiresAt: value.refreshTokenExpiresAt,
  };

  if (record.kind === "staff") {
    return isAuthStaff(record.staff)
      ? { ...tokens, kind: "staff", customer: null, staff: record.staff }
      : null;
  }
  if (record.kind === "customer" || record.kind === undefined) {
    return isAuthCustomer(record.customer)
      ? { ...tokens, kind: "customer", customer: record.customer, staff: null }
      : null;
  }
  return null;
}

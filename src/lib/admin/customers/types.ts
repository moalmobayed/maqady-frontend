export type AdminCustomerStatus = "active" | "blocked";

export type AdminCustomer = {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  status: AdminCustomerStatus;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  joinedAt: string;
  lastSignInAt: string | null;
  updatedAt: string;
  stats: {
    bookings: number;
    spent: {
      amount: number;
      currency: string;
    };
    noShows: number;
    lastBookingAt: string | null;
  };
};

export type AdminCustomersPage = {
  items: AdminCustomer[];
  nextCursor: string | null;
  total: number;
};

export type AdminCustomerDetail = AdminCustomer & {
  recentBookings: unknown[];
};

export type AdminCustomerUpdatePayload = Pick<
  AdminCustomer,
  "fullName" | "email" | "phone" | "status"
>;

export type AdminCustomerDeletion = {
  customerId: number;
  anonymisedAt: string;
  bookingsKept: number;
  removed: {
    sessions: number;
    oneTimeTokens: number;
    idempotencyKeys: number;
    messages: number;
    bookingNotes: number;
    bookingContacts: number;
  };
};

export type AdminCustomerPasswordResetRequest = {
  channel: "email";
  queuedAt: string;
};

export type AdminCustomerApiResult<T> =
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

function isNullableDate(value: unknown): value is string | null {
  return value === null || isDate(value);
}

function isAdminCustomerStatus(value: unknown): value is AdminCustomerStatus {
  return value === "active" || value === "blocked";
}

export function isAdminCustomer(value: unknown): value is AdminCustomer {
  return (
    isRecord(value) &&
    isPositiveId(value.id) &&
    typeof value.fullName === "string" &&
    Boolean(value.fullName.trim()) &&
    typeof value.email === "string" &&
    Boolean(value.email.trim()) &&
    (value.phone === null || typeof value.phone === "string") &&
    isAdminCustomerStatus(value.status) &&
    typeof value.emailVerified === "boolean" &&
    isNullableDate(value.emailVerifiedAt) &&
    isDate(value.joinedAt) &&
    isNullableDate(value.lastSignInAt) &&
    isDate(value.updatedAt) &&
    isRecord(value.stats) &&
    typeof value.stats.bookings === "number" &&
    Number.isSafeInteger(value.stats.bookings) &&
    value.stats.bookings >= 0 &&
    isRecord(value.stats.spent) &&
    typeof value.stats.spent.amount === "number" &&
    Number.isFinite(value.stats.spent.amount) &&
    value.stats.spent.amount >= 0 &&
    typeof value.stats.spent.currency === "string" &&
    /^[A-Z]{3}$/.test(value.stats.spent.currency) &&
    typeof value.stats.noShows === "number" &&
    Number.isSafeInteger(value.stats.noShows) &&
    value.stats.noShows >= 0 &&
    isNullableDate(value.stats.lastBookingAt)
  );
}

export function isAdminCustomerDetail(
  value: unknown,
): value is AdminCustomerDetail {
  return (
    isAdminCustomer(value) &&
    "recentBookings" in value &&
    Array.isArray(value.recentBookings)
  );
}

export function isAdminCustomerDeletion(
  value: unknown,
): value is AdminCustomerDeletion {
  return (
    isRecord(value) &&
    isPositiveId(value.customerId) &&
    isDate(value.anonymisedAt) &&
    typeof value.bookingsKept === "number" &&
    Number.isSafeInteger(value.bookingsKept) &&
    value.bookingsKept >= 0 &&
    isRecord(value.removed) &&
    [
      value.removed.sessions,
      value.removed.oneTimeTokens,
      value.removed.idempotencyKeys,
      value.removed.messages,
      value.removed.bookingNotes,
      value.removed.bookingContacts,
    ].every(
      (count) =>
        typeof count === "number" &&
        Number.isSafeInteger(count) &&
        count >= 0,
    )
  );
}

export function isAdminCustomerPasswordResetRequest(
  value: unknown,
): value is AdminCustomerPasswordResetRequest {
  return (
    isRecord(value) &&
    value.channel === "email" &&
    isDate(value.queuedAt)
  );
}

export function isAdminCustomersPage(
  value: unknown,
): value is AdminCustomersPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isAdminCustomer) &&
    (value.nextCursor === null ||
      (typeof value.nextCursor === "string" &&
        Boolean(value.nextCursor.trim()))) &&
    typeof value.total === "number" &&
    Number.isSafeInteger(value.total) &&
    value.total >= 0
  );
}

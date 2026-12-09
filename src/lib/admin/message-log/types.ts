export type AdminMessageChannel = "email" | "sms";
export type AdminMessageStatus = "sent" | "queued" | "failed";

export type AdminMessageRelated = {
  customerId: number | null;
  staffUserId: number | null;
  bookingId: number | null;
};

export type AdminMessageLogEntry = {
  id: number;
  channel: AdminMessageChannel;
  template: string;
  recipient: string;
  subject: string;
  status: AdminMessageStatus;
  attempts: number;
  lastErrorCode: string | null;
  nextAttemptAt: string | null;
  sentAt: string | null;
  related: AdminMessageRelated;
  createdAt: string;
};

export type AdminMessageLogPage = {
  items: AdminMessageLogEntry[];
  nextCursor: string | null;
  total: number;
};

export type AdminMessageDetail = AdminMessageLogEntry & {
  bodyText: string;
  updatedAt: string;
};

export type AdminMessageApiResult<T> =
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

function isNullablePositiveId(value: unknown): value is number | null {
  return value === null || isPositiveId(value);
}

function isNullableDate(value: unknown): value is string | null {
  return value === null || isValidDate(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isAdminMessageChannel(
  value: unknown,
): value is AdminMessageChannel {
  return value === "email" || value === "sms";
}

function isAdminMessageStatus(
  value: unknown,
): value is AdminMessageStatus {
  return value === "sent" || value === "queued" || value === "failed";
}

function isAdminMessageRelated(value: unknown): value is AdminMessageRelated {
  return (
    isRecord(value) &&
    isNullablePositiveId(value.customerId) &&
    isNullablePositiveId(value.staffUserId) &&
    isNullablePositiveId(value.bookingId)
  );
}

function hasAdminMessageLogEntryShape(
  value: Record<string, unknown>,
): boolean {
  return (
    isPositiveId(value.id) &&
    isAdminMessageChannel(value.channel) &&
    typeof value.template === "string" &&
    typeof value.recipient === "string" &&
    typeof value.subject === "string" &&
    isAdminMessageStatus(value.status) &&
    typeof value.attempts === "number" &&
    Number.isSafeInteger(value.attempts) &&
    value.attempts >= 0 &&
    (value.lastErrorCode === null ||
      typeof value.lastErrorCode === "string") &&
    isNullableDate(value.nextAttemptAt) &&
    isNullableDate(value.sentAt) &&
    isAdminMessageRelated(value.related) &&
    isValidDate(value.createdAt)
  );
}

export function isAdminMessageLogEntry(
  value: unknown,
): value is AdminMessageLogEntry {
  return isRecord(value) && hasAdminMessageLogEntryShape(value);
}

export function isAdminMessageLogPage(
  value: unknown,
): value is AdminMessageLogPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isAdminMessageLogEntry) &&
    (value.nextCursor === null ||
      (typeof value.nextCursor === "string" &&
        Boolean(value.nextCursor.trim()))) &&
    typeof value.total === "number" &&
    Number.isSafeInteger(value.total) &&
    value.total >= 0
  );
}

export function isAdminMessageDetail(
  value: unknown,
): value is AdminMessageDetail {
  return (
    isRecord(value) &&
    hasAdminMessageLogEntryShape(value) &&
    typeof value.bodyText === "string" &&
    isValidDate(value.updatedAt)
  );
}

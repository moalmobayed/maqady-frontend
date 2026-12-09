export type AdminActivityEntry = {
  id: number;
  occurredAt: string;
  cinemaDate: string;
  action: string;
  actor: {
    kind: string;
    staff: { id: number; fullName: string } | null;
    customerId: number | null;
  };
  entity: {
    type: string;
    id: number | string;
  };
  booking: { reference: string } | null;
  changedFields: unknown[];
  metadata: Record<string, unknown>;
};

export type AdminActivityPage = {
  items: AdminActivityEntry[];
  nextCursor: string | null;
  total: number;
};

export type AdminActivityResult =
  | { ok: true; data: AdminActivityPage }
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

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isValidCinemaDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isAdminActivityEntry(value: unknown): value is AdminActivityEntry {
  if (
    !isRecord(value) ||
    !isPositiveId(value.id) ||
    !isValidDate(value.occurredAt) ||
    !isValidCinemaDate(value.cinemaDate) ||
    typeof value.action !== "string" ||
    !value.action.trim() ||
    !isRecord(value.actor) ||
    typeof value.actor.kind !== "string" ||
    !value.actor.kind.trim() ||
    !isNullablePositiveId(value.actor.customerId) ||
    !isRecord(value.entity) ||
    typeof value.entity.type !== "string" ||
    !value.entity.type.trim() ||
    !(
      isPositiveId(value.entity.id) ||
      (typeof value.entity.id === "string" && value.entity.id.length > 0)
    ) ||
    !Array.isArray(value.changedFields) ||
    !isRecord(value.metadata)
  ) {
    return false;
  }

  const staff = value.actor.staff;
  if (
    staff !== null &&
    (!isRecord(staff) ||
      !isPositiveId(staff.id) ||
      typeof staff.fullName !== "string" ||
      !staff.fullName.trim())
  ) {
    return false;
  }

  const booking = value.booking;
  return (
    booking === null ||
    (isRecord(booking) &&
      typeof booking.reference === "string" &&
      booking.reference.length > 0)
  );
}

export function isAdminActivityPage(
  value: unknown,
): value is AdminActivityPage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isAdminActivityEntry) &&
    (typeof value.nextCursor === "string" || value.nextCursor === null) &&
    typeof value.total === "number" &&
    Number.isSafeInteger(value.total) &&
    value.total >= 0
  );
}

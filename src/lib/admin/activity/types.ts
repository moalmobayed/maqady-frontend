import { parsePageMeta } from "@/lib/admin/list-query";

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
    id: number | null;
  };
  booking: { reference: string } | null;
  changedFields: unknown[];
  metadata: Record<string, unknown>;
};

export type AdminActivityPage = {
  items: AdminActivityEntry[];
  nextCursor: string | null;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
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

function isOptionalNullablePositiveId(
  value: unknown,
): value is number | null | undefined {
  return value === undefined || isNullablePositiveId(value);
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

function isAdminActivityStaff(
  value: unknown,
): value is { id: number; fullName: string } {
  return (
    isRecord(value) &&
    isPositiveId(value.id) &&
    typeof value.fullName === "string" &&
    Boolean(value.fullName.trim())
  );
}

function isAdminActivityBooking(
  value: unknown,
): value is { reference: string } {
  return (
    isRecord(value) &&
    typeof value.reference === "string" &&
    value.reference.length > 0
  );
}

function parseAdminActivityEntry(
  value: unknown,
): AdminActivityEntry | null {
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
    !isOptionalNullablePositiveId(value.actor.customerId) ||
    !isRecord(value.entity) ||
    typeof value.entity.type !== "string" ||
    !value.entity.type.trim() ||
    !(
      isPositiveId(value.entity.id) ||
      value.entity.id === null
    )
  ) {
    return null;
  }

  const staff = value.actor.staff;
  if (
    staff !== undefined &&
    staff !== null &&
    !isAdminActivityStaff(staff)
  ) {
    return null;
  }

  const booking = value.booking;
  if (
    booking !== undefined &&
    booking !== null &&
    !isAdminActivityBooking(booking)
  ) {
    return null;
  }

  if (
    value.changedFields !== undefined &&
    value.changedFields !== null &&
    !Array.isArray(value.changedFields)
  ) {
    return null;
  }

  if (
    value.metadata !== undefined &&
    value.metadata !== null &&
    !isRecord(value.metadata)
  ) {
    return null;
  }

  return {
    id: value.id,
    occurredAt: value.occurredAt,
    cinemaDate: value.cinemaDate,
    action: value.action,
    actor: {
      kind: value.actor.kind,
      staff: staff ?? null,
      customerId:
        value.actor.customerId === undefined || value.actor.customerId === null
          ? null
          : value.actor.customerId,
    },
    entity: {
      type: value.entity.type,
      id: value.entity.id,
    },
    booking: booking ?? null,
    changedFields:
      value.changedFields === undefined || value.changedFields === null
        ? []
        : value.changedFields,
    metadata:
      value.metadata === undefined || value.metadata === null
        ? {}
        : value.metadata,
  };
}

export function parseAdminActivityPage(
  value: unknown,
): AdminActivityPage | null {
  if (
    !isRecord(value) ||
    !Array.isArray(value.items) ||
    (value.nextCursor !== undefined &&
      value.nextCursor !== null &&
      typeof value.nextCursor !== "string") ||
    typeof value.total !== "number" ||
    !Number.isSafeInteger(value.total) ||
    value.total < 0
  ) {
    return null;
  }

  const items: AdminActivityEntry[] = [];
  for (const item of value.items) {
    const parsedItem = parseAdminActivityEntry(item);
    if (!parsedItem) return null;
    items.push(parsedItem);
  }

  return {
    items,
    nextCursor:
      typeof value.nextCursor === "string" && value.nextCursor.trim()
        ? value.nextCursor
        : null,
    total: value.total,
    ...parsePageMeta(value, items.length),
  };
}

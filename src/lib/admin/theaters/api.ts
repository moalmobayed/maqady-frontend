import type {
  Facility,
  Hall,
  HallFormat,
  HallLayout,
  HallStatus,
  Page,
  Phone,
  SeatMark,
  SpecialDate,
  Theater,
  TheaterListItem,
  TheaterOverview,
  TheaterStatus,
  Zone,
} from "./types";

/** Calls the admin API through the session proxy (`/api/admin/backend/...`). */
const BASE = "/api/admin/backend";

/** An API refusal, carrying the API's error code and details when it sent them. */
export class AdminApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null,
    readonly details: Record<string, unknown> | null,
  ) {
    super(message);
  }
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorOf(status: number, payload: unknown): AdminApiError {
  const error = isRecord(payload) && isRecord(payload.error) ? payload.error : null;
  const message =
    (error && typeof error.message === "string" && error.message) ||
    (isRecord(payload) && typeof payload.message === "string" && payload.message) ||
    "Something went wrong. Please try again.";
  return new AdminApiError(
    message,
    status,
    error && typeof error.code === "string" ? error.code : null,
    error && isRecord(error.details) ? error.details : null,
  );
}

export async function call<T>(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (method === "POST") headers["idempotency-key"] = crypto.randomUUID();
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(`${BASE}/${path}`, {
    method,
    headers,
    cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined as T;
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    if (response.ok) throw new AdminApiError("The admin service sent an unreadable answer.", 502, null, null);
  }
  if (!response.ok) throw errorOf(response.status, payload);
  return payload as T;
}

/** Every page of a cursor-paginated list. */
async function all<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | null = null;
  do {
    const separator = path.includes("?") ? "&" : "?";
    const query: string = `limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const page: Page<T> = await call<Page<T>>("GET", `${path}${separator}${query}`);
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}

export type TheaterFields = {
  name: string;
  address: string;
  district: string;
  city: string;
  latitude: number;
  longitude: number;
  transitInfo?: string | null;
  parkingInfo?: string | null;
  email?: string | null;
  showContactsPublic?: boolean;
  postalCode?: string | null;
  whatsapp?: string | null;
};

export type DayHoursInput =
  | { weekday: number; closed: true }
  | { weekday: number; closed: false; opens: string; closes: string };

export type SpecialDateInput = {
  cinemaDate: string;
  label: string;
  closed: boolean;
  opens?: string;
  closes?: string;
};

export const theatersApi = {
  list: () => all<TheaterListItem>("theaters"),
  get: (id: number) => call<Theater>("GET", `theaters/${id}`),
  create: (fields: TheaterFields) => call<Theater>("POST", "theaters", fields),
  update: (id: number, fields: Partial<TheaterFields> & { status?: TheaterStatus }) =>
    call<Theater>("PATCH", `theaters/${id}`, fields),
  remove: (id: number) => call<void>("DELETE", `theaters/${id}`),
  replaceHours: (id: number, days: DayHoursInput[]) =>
    call<Theater>("PUT", `theaters/${id}/hours`, { days }),
  replacePhones: (id: number, phones: Phone[]) =>
    call<Theater>("PUT", `theaters/${id}/phones`, { phones }),
  replaceFacilities: (id: number, facilities: Facility[]) =>
    call<Theater>("PUT", `theaters/${id}/facilities`, { facilities }),
  replacePrices: (id: number, prices: Record<Zone, number>) =>
    call<Theater>("PUT", `theaters/${id}/prices`, {
      front: { amount: prices.front, currency: "EGP" },
      middle: { amount: prices.middle, currency: "EGP" },
      back: { amount: prices.back, currency: "EGP" },
    }),
  addSpecialDate: (id: number, input: SpecialDateInput) =>
    call<SpecialDate>("POST", `theaters/${id}/special-dates`, input),
  removeSpecialDate: (id: number, specialDateId: number) =>
    call<void>("DELETE", `theaters/${id}/special-dates/${specialDateId}`),
  overview: (period: "today" | "30d", theaterId?: number) =>
    call<TheaterOverview>(
      "GET",
      `overview?period=${period}${theaterId === undefined ? "" : `&theaterId=${theaterId}`}`,
    ),
};

export const hallsApi = {
  ofTheater: (theaterId: number) => all<Hall>(`theaters/${theaterId}/halls`),
  get: (id: number) => call<Hall>("GET", `halls/${id}`),
  create: (theaterId: number, name: string) =>
    call<Hall>("POST", `theaters/${theaterId}/halls`, { name }),
  update: (id: number, fields: { name?: string; status?: HallStatus; format?: HallFormat }) =>
    call<Hall>("PATCH", `halls/${id}`, fields),
  remove: (id: number) => call<void>("DELETE", `halls/${id}`),
  layout: (id: number) => call<HallLayout>("GET", `halls/${id}/layout`),
  replaceLayout: (
    id: number,
    layout: { rowCount: number; seatsPerRow: number; rowZones: Zone[]; seatMarks: SeatMark[] },
  ) => call<HallLayout>("PUT", `halls/${id}/layout`, layout),
};

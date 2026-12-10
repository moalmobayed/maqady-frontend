import { call } from "@/lib/admin/theaters/api";
import type {
  AdminBooking,
  BookingEditPreview,
  BookingListItem,
  BookingNote,
  BookingSummary,
  CounterCustomer,
  CounterPaymentMethod,
  CustomerHit,
  DayShowtimes,
  EditBookingInput,
  Page,
  SeatSnapshot,
  ShowtimeSeatPage,
} from "./types";

export type BookingFilters = {
  q?: string;
  status?: string;
  method?: string;
  channel?: string;
  dateFrom?: string;
  dateTo?: string;
};

/** The filters as a query string, without empty ones. */
export function filterQuery(filters: BookingFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

const ref = (reference: string) => encodeURIComponent(reference);

export const bookingsApi = {
  list: (filters: BookingFilters, cursor: string | null) => {
    const query = filterQuery(filters);
    const page = `limit=25${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    return call<Page<BookingListItem>>("GET", `bookings?${query ? `${query}&` : ""}${page}`);
  },
  summary: () => call<BookingSummary>("GET", "bookings/summary"),
  get: (reference: string) => call<AdminBooking>("GET", `bookings/${ref(reference)}`),
  notes: (reference: string) => call<Page<BookingNote>>("GET", `bookings/${ref(reference)}/notes?limit=100`),
  addNote: (reference: string, body: string) => call<BookingNote>("POST", `bookings/${ref(reference)}/notes`, { body }),
  resend: (reference: string) =>
    call<{ channels: ("email" | "sms")[]; queuedAt: string }>("POST", `bookings/${ref(reference)}/ticket-deliveries`),
  refund: (reference: string) => call<unknown>("POST", `bookings/${ref(reference)}/refunds`),
  previewEdit: (reference: string, input: EditBookingInput) =>
    call<BookingEditPreview>("POST", `bookings/${ref(reference)}/edit-previews`, input),
  edit: (reference: string, input: EditBookingInput) => call<unknown>("POST", `bookings/${ref(reference)}/edits`, input),
  hold: (showtimeId: number, seats: string[]) =>
    call<{ reference: string }>("POST", "counter-holds", { showtimeId, seats }),
  releaseHold: (reference: string) => call<void>("DELETE", `counter-holds/${ref(reference)}`),
  pay: (reference: string, method: CounterPaymentMethod, receiptReference: string | null, customer: CounterCustomer) =>
    call<unknown>("POST", `bookings/${ref(reference)}/counter-payments`, { method, receiptReference, customer }),
  day: (theaterId: number, date: string) =>
    call<DayShowtimes>("GET", `showtimes?theaterId=${theaterId}&date=${date}&limit=100`),
  seatPage: (showtimeId: number) => call<ShowtimeSeatPage>("GET", `public/showtimes/${showtimeId}`),
  seats: (showtimeId: number) => call<SeatSnapshot>("GET", `public/showtimes/${showtimeId}/seats`),
  customers: (q: string) =>
    call<Page<CustomerHit>>("GET", `customers?q=${encodeURIComponent(q)}&limit=6&status=active`),
};

/** Where the CSV export downloads from, under the same filters as the table. */
export function exportUrl(filters: BookingFilters): string {
  const query = filterQuery(filters);
  return `/api/admin/backend/exports/bookings.csv${query ? `?${query}` : ""}`;
}

export function ticketUrl(reference: string): string {
  return `/api/admin/backend/bookings/${ref(reference)}/ticket.pdf`;
}

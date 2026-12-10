import { pageParams, type PageResult, type TableQueryState } from "@/components/ui/data-table";
import { call } from "@/lib/admin/theaters/api";
import { adminHttp } from "@/lib/http/client";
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

/** The API takes a search of 2+ characters; a single character searches nothing yet. */
export function searchableQ(q: string): string {
  return q.trim().length >= 2 ? q.trim() : "";
}

const ref = (reference: string) => encodeURIComponent(reference);

export const bookingsApi = {
  /** One page of the bookings table (page mode: page, pageSize, sort, order, q and the filters). */
  tablePage: async (state: TableQueryState, signal: AbortSignal): Promise<PageResult<BookingListItem>> => {
    const { data } = await adminHttp.get<Page<BookingListItem>>("bookings", {
      params: pageParams({ ...state, q: searchableQ(state.q) }),
      signal,
    });
    return {
      items: data.items,
      total: data.total,
      page: state.page,
      pageSize: state.pageSize,
      totalPages: Math.max(1, Math.ceil(data.total / state.pageSize)),
    };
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

export function ticketUrl(reference: string): string {
  return `/api/admin/backend/bookings/${ref(reference)}/ticket.pdf`;
}

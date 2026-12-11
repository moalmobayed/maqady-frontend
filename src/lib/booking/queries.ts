"use client";

import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { ApiError, fileNameFrom, http, saveBlob } from "@/lib/http/client";
import type {
  Booking,
  MyBookingPage,
  MyBookingsTab,
  PaymentMethod,
  PaymentResult,
  PaymentToken,
  SeatPage,
  SeatSnapshot,
} from "./types";

/** How often the seat map asks again who took what (the map is live). */
export const SEAT_MAP_REFRESH_MS = 10_000;

export const bookingKeys = {
  all: ["booking"] as const,
  seatPage: (showtimeId: number) => [...bookingKeys.all, "seat-page", showtimeId] as const,
  seats: (showtimeId: number) => [...bookingKeys.all, "seats", showtimeId] as const,
  booking: (reference: string) => [...bookingKeys.all, "booking", reference] as const,
  myBookings: (tab: MyBookingsTab) => [...bookingKeys.all, "mine", tab] as const,
};

/**
 * The server's clock minus this browser's, measured when an answer arrived. Every countdown
 * adds it to `Date.now()`, so expiry is judged by the server's stored timestamps, not by when
 * this page happened to start a timer.
 */
export type Clocked<T> = T & { clockOffsetMs: number };

export function clocked<T extends { serverTime: string }>(value: T): Clocked<T> {
  const server = Date.parse(value.serverTime);
  return { ...value, clockOffsetMs: Number.isFinite(server) ? server - Date.now() : 0 };
}

const newKey = () => crypto.randomUUID();

export function useSeatPage(showtimeId: number) {
  return useQuery({
    queryKey: bookingKeys.seatPage(showtimeId),
    queryFn: async () => (await http.get<SeatPage>(`/api/showtimes/${showtimeId}`)).data,
    staleTime: 60_000,
  });
}

export function useSeatSnapshot(showtimeId: number, enabled: boolean) {
  return useQuery({
    queryKey: bookingKeys.seats(showtimeId),
    queryFn: async () => clocked((await http.get<SeatSnapshot>(`/api/showtimes/${showtimeId}/seats`)).data),
    enabled,
    refetchInterval: SEAT_MAP_REFRESH_MS,
    refetchIntervalInBackground: false,
  });
}

export function useBooking(
  reference: string,
  {
    refetchInterval,
    enabled = true,
  }: { refetchInterval?: (booking: Clocked<Booking> | undefined) => number | false; enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: bookingKeys.booking(reference),
    enabled,
    queryFn: async () => clocked((await http.get<Booking>(`/api/bookings/${reference}`)).data),
    retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status > 0 && error.status < 500),
    refetchInterval: refetchInterval ? (query) => refetchInterval(query.state.data) : undefined,
  });
}

/** The signed-in customer's bookings in one tab, a page at a time (cursor-paginated). */
export function useMyBookings(tab: MyBookingsTab) {
  return useInfiniteQuery({
    queryKey: bookingKeys.myBookings(tab),
    queryFn: async ({ pageParam }) =>
      (
        await http.get<MyBookingPage>("/api/me/bookings", {
          params: { tab, ...(pageParam ? { cursor: pageParam } : {}) },
        })
      ).data,
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status > 0 && error.status < 500),
  });
}

export function useCreateHold(showtimeId: number) {
  return useMutation({
    mutationFn: async (seats: string[]) =>
      clocked(
        (
          await http.post<Booking>(
            `/api/showtimes/${showtimeId}/holds`,
            { seats },
            { headers: { "idempotency-key": newKey() } },
          )
        ).data,
      ),
  });
}

export function useClaimHold() {
  return useMutation({
    mutationFn: async (reference: string) =>
      clocked(
        (
          await http.post<Booking>(`/api/holds/${reference}/claims`, undefined, {
            headers: { "idempotency-key": newKey() },
          })
        ).data,
      ),
  });
}

export async function releaseHold(reference: string): Promise<void> {
  await http.delete(`/api/holds/${reference}`);
}

export function usePay(reference: string) {
  return useMutation({
    /** `key` is one press of Pay: a retry of the same press sends the same key. */
    mutationFn: async (input: { method: PaymentMethod; token: PaymentToken; key: string }) =>
      (
        await http.post<PaymentResult>(
          `/api/bookings/${reference}/payments`,
          { method: input.method, token: input.token },
          { headers: { "idempotency-key": input.key } },
        )
      ).data,
  });
}

/** Saves the PDF ticket or the calendar file the API builds for the owner. */
export async function downloadTicketFile(reference: string, kind: "ticket.pdf" | "calendar.ics"): Promise<void> {
  const response = await http.get<Blob>(`/api/bookings/${reference}/${kind}`, { responseType: "blob" });
  const fallback = kind === "ticket.pdf" ? `maqady-ticket-${reference}.pdf` : `maqady-${reference}.ics`;
  saveBlob(response.data, fileNameFrom(response.headers["content-disposition"], fallback));
}

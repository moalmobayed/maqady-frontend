import { clock12 } from "@/lib/clock";
import type { BookingShowtime, Money, SeatLine, SeatZone } from "./types";

export const ZONE_NAMES: Record<SeatZone, string> = {
  front: "Front",
  middle: "Middle",
  back: "Back",
};

export const ZONE_ORDER: SeatZone[] = ["front", "middle", "back"];

/** "EGP 380": minor units to the whole amount, as the design writes prices. */
export function formatMoney(money: Money): string {
  const amount = (money.amount / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${money.currency} ${amount}`;
}

/** "7:30 PM": the Cairo wall-clock time an API timestamp carries (it is sent with Cairo's offset). */
export function cinemaTime(value: string): string {
  const time = /T(\d{2}:\d{2})/.exec(value)?.[1];
  return time ? clock12(time) : "";
}

/** "Thu 15 Oct" (or "Thu 15 Oct 2026"): the Cairo calendar date of an API timestamp. */
export function cinemaDay(value: string, withYear = false): string {
  const date = /^(\d{4}-\d{2}-\d{2})/.exec(value)?.[1];
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).formatToParts(new Date(`${date}T12:00:00Z`));
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return [part("weekday"), part("day"), part("month"), withYear ? part("year") : ""]
    .filter(Boolean)
    .join(" ");
}

/** "Thu 15 Oct · 7:30 PM – 10:25 PM". */
export function showtimeRange(showtime: Pick<BookingShowtime, "startsAt" | "endsAt">, withYear = false): string {
  return `${cinemaDay(showtime.startsAt, withYear)} · ${cinemaTime(showtime.startsAt)} – ${cinemaTime(showtime.endsAt)}`;
}

export function hallLabel(showtime: Pick<BookingShowtime, "theater" | "hall">): string {
  return `${showtime.theater.name} · ${showtime.hall.name}`;
}

/** "Middle · F7, F8 · 2 × EGP 190". */
export function seatLineText(line: SeatLine): string {
  return `${ZONE_NAMES[line.zone]} · ${line.labels.join(", ")} · ${line.count} × ${formatMoney(line.unitPrice)}`;
}

/** Row letter, then seat number: "A2" before "A10" before "B1". */
export function compareSeatLabels(first: string, second: string): number {
  const row = first.charCodeAt(0) - second.charCodeAt(0);
  return row !== 0 ? row : Number(first.slice(1)) - Number(second.slice(1));
}

export function directionsUrl(theater: BookingShowtime["theater"]): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${theater.latitude},${theater.longitude}`;
}

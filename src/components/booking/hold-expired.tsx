"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { releaseHold } from "@/lib/booking/queries";
import { saveHold } from "@/lib/booking/selection";
import type { Booking } from "@/lib/booking/types";
import { BOOKING_PAGE } from "./booking-header";
import { HoldTimer } from "./hold-timer";

/** "Time ran out": the hold ended before payment; nothing was charged. */
export function HoldExpired({ booking, totalSeconds }: { booking: Booking; totalSeconds: number }) {
  const seats = booking.seats.map((seat) => seat.label).join(", ") || "your seats";
  return (
    <div
      className={`${BOOKING_PAGE} booking-motion flex animate-[booking-rise_.5s_cubic-bezier(.2,.7,.2,1)_both] flex-col gap-5 pb-[clamp(56px,6.7vw,96px)] pt-[clamp(28px,3.9vw,56px)]`}
    >
      <div className="flex max-w-[760px] flex-col gap-5">
        <HoldTimer variant="block" seconds={0} totalSeconds={totalSeconds} />
        <h2 className="font-cinema-display text-[clamp(44px,5vw,64px)] font-extrabold uppercase leading-[0.92]">Time ran out</h2>
        <p className="text-base leading-relaxed text-[#C9C0B7]">
          We held {seats} for {Math.round(totalSeconds / 60)} minutes and then released them for other guests. You haven’t
          been charged. They may still be free.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`/showtimes/${booking.showtime.id}/seats`}
            className="inline-flex h-[54px] items-center bg-primary px-6 text-[15px] font-bold"
          >
            Pick seats again
          </Link>
          <Link
            href={`/movies/${booking.showtime.movie.id}#showtimes`}
            className="inline-flex h-[54px] items-center border border-[#F4EEE8]/30 px-5 text-[15px] font-semibold text-[#F4EEE8]"
          >
            Change showtime
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * "Back to seats" from sign-in or checkout: releases the hold so its seats are free again, then
 * returns to the map, where the picked seats are still selected.
 */
export function useBackToSeats(booking: Booking | undefined, fallback: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const href = booking ? `/showtimes/${booking.showtime.id}/seats` : fallback;

  async function back() {
    if (!booking || booking.status !== "held" || booking.paymentStatus === "processing") {
      router.push(href);
      return;
    }
    setBusy(true);
    try {
      await releaseHold(booking.reference);
      saveHold(null);
    } catch {
      // The hold ends by itself; the map shows the seats free once it does.
    }
    router.push(href);
  }

  return { busy, back, href };
}

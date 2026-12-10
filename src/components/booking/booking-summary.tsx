import type { ReactNode } from "react";
import { MediaImage } from "@/components/home/media-image";
import { cinemaDay, cinemaTime, formatMoney, hallLabel, seatLineText, showtimeRange } from "@/lib/booking/format";
import type { Booking } from "@/lib/booking/types";

/** Poster, title and where/when of a held booking: the top of the sign-in and checkout summaries. */
export function BookingSummaryHead({
  booking,
  detail,
  aside,
}: {
  booking: Booking;
  detail: "short" | "full";
  aside?: ReactNode;
}) {
  const { showtime } = booking;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <MediaImage
        image={showtime.movie.poster}
        alt={`Poster for ${showtime.movie.title}`}
        className="aspect-[2/3] w-16 shrink-0"
        preferredVariant="small"
      />
      <div className="flex min-w-0 flex-[1_1_180px] flex-col gap-1.5">
        <span className="font-cinema-display text-2xl font-extrabold uppercase leading-none">{showtime.movie.title}</span>
        {detail === "short" ? (
          <span className="text-[13px] text-[#A79E95]">
            {hallLabel(showtime)} · {cinemaDay(showtime.startsAt)} · {cinemaTime(showtime.startsAt)}
          </span>
        ) : (
          <>
            <span className="text-[13px] text-[#A79E95]">{hallLabel(showtime)}</span>
            <span className="text-[13px] text-[#A79E95]">{showtimeRange(showtime, true)}</span>
          </>
        )}
      </div>
      {aside}
    </div>
  );
}

/** "Middle · F7, F8 · 2 × EGP 190 ……… EGP 380", one line per zone. */
export function SeatLines({ booking, className = "text-sm" }: { booking: Booking; className?: string }) {
  return (
    <ul className={`flex flex-col gap-2 ${className}`}>
      {booking.seatLines.map((line) => (
        <li key={line.zone} className="flex justify-between gap-3">
          <span className="text-[#D9D1C9]">{seatLineText(line)}</span>
          <span className="shrink-0">{formatMoney(line.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MediaImage } from "@/components/home/media-image";
import { CalendarDays, Download, List, Navigation } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast-provider";
import { cinemaDay, cinemaTime, directionsUrl, formatMoney, hallLabel } from "@/lib/booking/format";
import { bookingKeys, downloadTicketFile, useBooking } from "@/lib/booking/queries";
import type { Booking, Payment } from "@/lib/booking/types";
import type { ImageAsset } from "@/lib/home/types";
import { ApiError, http } from "@/lib/http/client";
import { BOOKING_PAGE, BookingHeader } from "./booking-header";
import { BookingState } from "./booking-state";
import { TicketQr } from "./ticket-qr";

const TITLE = "Confirmation";
const MY_BOOKINGS_HREF = "/my-bookings";

const BRANDS: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", meeza: "Meeza" };

function paidWith(payment: Payment | null): string {
  if (!payment) return "";
  if (payment.card) return `${BRANDS[payment.card.brand] ?? payment.card.brand} •••• ${payment.card.last4}`;
  if (payment.walletType) return payment.walletType === "apple_pay" ? "Apple Pay" : "Google Pay";
  return payment.method === "cash" ? "Cash" : "Card";
}

const STATUS_LABEL: Partial<Record<Booking["status"], string>> = {
  confirmed: "Confirmed",
  completed: "Completed",
  refunded: "Refunded",
};

/** The movie's backdrop for the ticket card; the poster stands in until (or unless) it loads. */
function useBackdrop(movieId: number | undefined) {
  return useQuery({
    queryKey: [...bookingKeys.all, "backdrop", movieId],
    queryFn: async () => {
      const response = await http.get<{ movie?: { backdrop?: ImageAsset | null } }>(`/api/movies/${movieId}/details`);
      return response.data.movie?.backdrop ?? null;
    },
    enabled: movieId !== undefined,
    staleTime: 5 * 60_000,
  });
}

/** Step 04: "You’re booked", with the ticket, its QR code and the downloads. */
export function BookingConfirmationPage({
  reference,
  email,
  hasPhone,
}: {
  reference: string;
  email: string | null;
  hasPhone: boolean;
}) {
  const router = useRouter();
  const bookingQuery = useBooking(reference, {
    refetchInterval: (booking) => (booking?.paymentStatus === "processing" ? 2000 : false),
  });
  const booking = bookingQuery.data;
  const backdrop = useBackdrop(booking?.showtime.movie.id);
  const unpaidHold = booking?.status === "held" && booking.paymentStatus !== "processing";

  useEffect(() => {
    if (unpaidHold) router.replace(`/bookings/${reference}/checkout`);
  }, [unpaidHold, reference, router]);

  if (bookingQuery.error instanceof ApiError && bookingQuery.error.status === 401) {
    return <BookingState kind="session" title={TITLE} returnTo={`/bookings/${reference}`} />;
  }
  if (bookingQuery.error instanceof ApiError && bookingQuery.error.status === 404) {
    return (
      <BookingState
        kind="empty"
        title={TITLE}
        heading="Booking not found"
        body="Check the link in your email, or open My bookings."
        action={{ label: "My bookings", href: MY_BOOKINGS_HREF }}
      />
    );
  }
  if (bookingQuery.isError && !booking) {
    return <BookingState kind="error" title={TITLE} error={bookingQuery.error} onRetry={() => void bookingQuery.refetch()} />;
  }
  if (!booking || unpaidHold) return <BookingState kind="loading" title={TITLE} />;
  if (booking.paymentStatus === "processing") {
    return (
      <BookingState
        kind="pending"
        title={TITLE}
        heading="Confirming your booking"
        body="Payment received. Your tickets will appear here in a few seconds."
      />
    );
  }
  if (booking.status === "abandoned" || booking.status === "failed" || !booking.ticket) {
    return (
      <BookingState
        kind="empty"
        title={TITLE}
        heading="Nothing to pay for"
        body="Your seat hold has ended. Choose seats again to continue."
        action={{ label: "Choose seats", href: `/showtimes/${booking.showtime.id}/seats` }}
      />
    );
  }

  return <Ticket booking={booking} ticket={booking.ticket} email={email} hasPhone={hasPhone} backdrop={backdrop.data ?? null} />;
}

function Ticket({
  booking,
  ticket,
  email,
  hasPhone,
  backdrop,
}: {
  booking: Booking;
  ticket: NonNullable<Booking["ticket"]>;
  email: string | null;
  hasPhone: boolean;
  backdrop: ImageAsset | null;
}) {
  const showToast = useToast();
  const [downloading, setDownloading] = useState<"ticket.pdf" | "calendar.ics" | null>(null);
  const { showtime } = booking;
  const seats = booking.seats.map((seat) => seat.label).join(", ");
  const statusLabel = STATUS_LABEL[booking.status] ?? "Confirmed";
  const badge = booking.status === "refunded" ? "Refunded" : booking.status === "completed" ? "Completed" : "Paid · confirmed";

  async function download(kind: "ticket.pdf" | "calendar.ics") {
    setDownloading(kind);
    try {
      await downloadTicketFile(booking.reference, kind);
      showToast({
        title: kind === "ticket.pdf" ? "Ticket downloaded" : "Calendar event downloaded",
        message: kind === "ticket.pdf" ? "Your PDF ticket is saved." : "Open the file to add the showtime to your calendar.",
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Download failed",
        message: error instanceof Error ? error.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setDownloading(null);
    }
  }

  const facts: { term: string; value: string; mono?: boolean; dot?: boolean }[] = [
    { term: "Booking number", value: booking.reference, mono: true },
    { term: "Paid", value: `${formatMoney(booking.payment?.amount ?? booking.total)}${booking.payment ? ` · ${paidWith(booking.payment)}` : ""}` },
    { term: "Status", value: statusLabel, dot: booking.status !== "refunded" },
    { term: "Cinema", value: hallLabel(showtime) },
  ];
  const ticketFacts: { term: string; value: string; wide?: boolean }[] = [
    { term: "Date", value: cinemaDay(showtime.startsAt) },
    { term: "Time", value: cinemaTime(showtime.startsAt) },
    { term: "Hall", value: showtime.hall.name.replace(/^hall\s+/i, "") },
    { term: "Cinema", value: showtime.theater.name, wide: true },
    { term: "Seats", value: seats },
  ];
  const secondary =
    "inline-flex h-[54px] items-center gap-2.5 border border-[#F4EEE8]/30 bg-transparent px-[18px] text-[15px] font-semibold text-[#F4EEE8]";

  return (
    <main className="flex flex-1 flex-col text-[#F4EEE8]">
      <BookingHeader title={TITLE} step={3} showtime={showtime} back={{ label: "Home", href: "/" }} />
      <div
        className={`${BOOKING_PAGE} flex flex-wrap items-start gap-x-[clamp(40px,5.6vw,80px)] gap-y-10 pb-[clamp(64px,7.8vw,112px)] pt-[clamp(28px,3.9vw,56px)]`}
      >
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-[22px]">
          <svg width="80" height="80" viewBox="0 0 64 64" fill="none" stroke="#F2601E" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="32" cy="32" r="29" className="booking-motion" style={{ ["--len" as string]: 183, strokeDasharray: 183, animation: "booking-draw .7s ease both" }} />
            <path d="M20 33l8 8 16-17" className="booking-motion" style={{ ["--len" as string]: 40, strokeDasharray: 40, animation: "booking-draw .45s .6s ease both" }} />
          </svg>
          <h2 className="booking-motion animate-[booking-rise_.8s_.2s_cubic-bezier(.2,.7,.2,1)_both] font-cinema-display text-[clamp(64px,10.4vw,150px)] font-extrabold uppercase leading-[0.82]">
            You’re
            <br />
            booked
          </h2>
          <p className="booking-motion max-w-[540px] animate-[booking-rise_.8s_.3s_cubic-bezier(.2,.7,.2,1)_both] text-[clamp(16px,1.25vw,18px)] leading-relaxed text-[#C9C0B7]">
            {email ? `We’ve emailed your tickets to ${email}` : "We’ve emailed your tickets"}
            {hasPhone ? " and sent a link by SMS" : ""}. Show the QR code at the entrance. Doors open 20 minutes before the film.
          </p>
          <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] border-t border-[#F4EEE8]/12">
            {facts.map((fact) => (
              <div key={fact.term} className="flex flex-col gap-1.5 border-b border-[#F4EEE8]/12 py-4">
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A79E95]">{fact.term}</dt>
                <dd className={`flex items-center gap-2 text-base ${fact.mono ? "font-mono" : ""}`}>
                  {fact.dot ? <span aria-hidden="true" className="size-2 rounded-full bg-[#3FBF7F]" /> : null}
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void download("ticket.pdf")}
              disabled={downloading !== null}
              aria-busy={downloading === "ticket.pdf" || undefined}
              className="inline-flex h-[54px] items-center gap-2.5 bg-primary px-5 text-[15px] font-bold"
            >
              <Download aria-hidden="true" className="size-[18px]" />
              {downloading === "ticket.pdf" ? "Preparing PDF…" : "Download ticket (PDF)"}
            </button>
            <button
              type="button"
              onClick={() => void download("calendar.ics")}
              disabled={downloading !== null}
              aria-busy={downloading === "calendar.ics" || undefined}
              className={secondary}
            >
              <CalendarDays aria-hidden="true" className="size-[18px]" />
              Add to calendar
            </button>
            <a href={directionsUrl(showtime.theater)} target="_blank" rel="noopener noreferrer" className={secondary}>
              <Navigation aria-hidden="true" className="size-[18px]" />
              Directions
              <span className="sr-only"> (opens Google Maps in a new tab)</span>
            </a>
            <Link href={MY_BOOKINGS_HREF} className={secondary}>
              <List aria-hidden="true" className="size-[18px]" />
              My bookings
            </Link>
          </div>
        </div>

        <article
          aria-label={`Ticket for ${showtime.movie.title}`}
          className="booking-motion flex w-full max-w-[540px] flex-[1_1_380px] animate-[booking-rise_1s_.35s_cubic-bezier(.2,.7,.2,1)_both] flex-col bg-[#F4EEE8] text-[#0D0B0A] shadow-[0_30px_60px_rgba(0,0,0,0.45)]"
        >
          <div className="relative h-[clamp(150px,13.9vw,200px)]">
            <MediaImage
              image={backdrop ?? showtime.movie.poster}
              alt={`Still from ${showtime.movie.title}`}
              className="h-full w-full"
              preferredVariant={backdrop ? "medium" : "large"}
            />
            <span className="absolute left-4 top-4 z-10 bg-[#3FBF7F] px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0D0B0A]">
              {badge}
            </span>
          </div>
          <div className="flex flex-col gap-3.5 px-[clamp(20px,2.2vw,30px)] py-6">
            <h3 className="font-cinema-display text-[clamp(34px,3.3vw,46px)] font-extrabold uppercase leading-[0.9]">
              {showtime.movie.title}
            </h3>
            <dl className="grid grid-cols-3 gap-3.5">
              {ticketFacts.map((fact) => (
                <div key={fact.term} className={`flex flex-col gap-1 ${fact.wide ? "col-span-2" : ""}`}>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6157]">{fact.term}</dt>
                  <dd className="font-cinema-display text-xl font-bold uppercase leading-none">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div aria-hidden="true" className="relative mx-[22px] h-0 border-t-2 border-dashed border-[#C9BFB4]">
            <span className="absolute -left-9 -top-3.5 size-7 rounded-full bg-background" />
            <span className="absolute -right-9 -top-3.5 size-7 rounded-full bg-background" />
          </div>
          <div className="flex flex-wrap items-center gap-5 px-[clamp(20px,2.2vw,30px)] pb-[26px] pt-[22px]">
            <TicketQr payload={ticket.qrCode} label={`QR code for booking ${booking.reference}`} className="size-[165px] shrink-0" />
            <div className="flex flex-[1_1_150px] flex-col gap-2">
              <span className="font-mono text-xl font-bold">{booking.reference}</span>
              <span className="text-sm leading-normal text-[#4A4038]">
                Scan at the entrance. Admits {ticket.admits}.
              </span>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { MediaImage } from "@/components/home/media-image";
import { Download, List, ShieldCheck, Ticket, TriangleAlert } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast-provider";
import { useAuthSessionQuery } from "@/lib/auth/queries";
import { cinemaDay, cinemaTime } from "@/lib/booking/format";
import { downloadTicketFile, useBooking } from "@/lib/booking/queries";
import type { Booking } from "@/lib/booking/types";
import { ApiError } from "@/lib/http/client";
import { BOOKING_PAGE } from "./booking-header";
import { BookingState, IconBox, Panel } from "./booking-state";
import { TicketQr } from "./ticket-qr";

/** The ticket QR payload the API signs: `MQ1.<reference>.<version>.<signature>`. */
const QR_PAYLOAD = /^MQ1\.(MQ-[2-9A-HJKMNP-Z]{6})\.([1-9][0-9]{0,4})\.([A-Za-z0-9_-]{22})$/;

const TITLE = "Your ticket";
const SECONDARY =
  "inline-flex h-[54px] items-center justify-center gap-2.5 border border-[#F4EEE8]/30 px-[18px] text-[15px] font-semibold text-[#F4EEE8] transition-colors hover:bg-white/5";
const PRIMARY =
  "inline-flex h-[54px] items-center justify-center gap-2.5 bg-primary px-5 text-[15px] font-bold text-primary-foreground transition-colors hover:bg-accent disabled:cursor-wait disabled:opacity-70";

/**
 * The QR link of the tickets email and SMS (`/ticket?token=<payload>`). The link itself is the
 * ticket: the page draws its QR code for anyone who has it. The movie, time and seats come from
 * the booking, which only its owner can read, so a signed-in owner sees them (and the PDF), and
 * anyone else gets the code with a way to sign in.
 */
export function TicketLinkPage({ token }: { token: string | null }) {
  const reference = token ? (QR_PAYLOAD.exec(token)?.[1] ?? null) : null;

  if (!token || !reference) {
    return (
      <BookingState
        kind="empty"
        title={TITLE}
        heading={token ? "Ticket link not recognised" : "Ticket link incomplete"}
        body={
          token
            ? "This link doesn’t contain a valid Maqady ticket. Open the tickets email again, or find the booking in My bookings."
            : "This page opens from the “Show ticket QR code” link in your tickets email or SMS. Open that link again, or find the booking in My bookings."
        }
        action={{ label: "My bookings", href: "/my-bookings" }}
      />
    );
  }

  return <TicketView token={token} reference={reference} />;
}

function TicketView({ token, reference }: { token: string; reference: string }) {
  const session = useAuthSessionQuery();
  const isCustomer = session.data?.authenticated === true && session.data.kind === "customer";
  const bookingQuery = useBooking(reference, { enabled: isCustomer });
  const booking = isCustomer ? bookingQuery.data : undefined;
  const loadingDetails = session.isPending || (isCustomer && bookingQuery.isPending);
  const notOwner = isCustomer && bookingQuery.error instanceof ApiError && bookingQuery.error.status === 404;
  const bookingHref = `/bookings/${reference}`;

  if (booking && !booking.ticket) {
    return (
      <main className={`${BOOKING_PAGE} flex flex-1 flex-col gap-8 pb-20 pt-24 text-[#F4EEE8] sm:pt-28`}>
        <TicketHeading reference={reference} />
        <Panel
          role="alert"
          tone="warn"
          icon={
            <IconBox color="#F2B33D">
              <TriangleAlert aria-hidden="true" className="size-7" />
            </IconBox>
          }
          heading="Ticket no longer valid"
          body={
            booking.status === "refunded"
              ? "This booking was refunded, so its ticket no longer admits anyone. The booking page has the details."
              : "This booking has no valid ticket right now. The booking page has the details."
          }
          actions={[
            { label: "Open booking", href: bookingHref },
            { label: "My bookings", href: "/my-bookings" },
          ]}
        />
      </main>
    );
  }

  // An edit to the booking issues a new code; the owner sees the current one.
  const replaced = booking?.ticket ? booking.ticket.qrCode !== token : false;
  const payload = booking?.ticket?.qrCode ?? token;

  return (
    <main className="flex flex-1 flex-col text-[#F4EEE8]">
      <div
        className={`${BOOKING_PAGE} flex flex-wrap items-start gap-x-[clamp(40px,5.6vw,80px)] gap-y-10 pb-[clamp(64px,7.8vw,112px)] pt-24 sm:pt-28`}
      >
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
          <TicketHeading reference={reference} />
          <p className="max-w-[540px] text-[clamp(16px,1.25vw,18px)] leading-relaxed text-[#C9C0B7]">
            Show this QR code at the entrance. Turn your screen brightness up, and keep the code to yourself: it
            admits whoever shows it.
          </p>

          {replaced ? (
            <p role="status" className="border border-[#F2B33D]/45 bg-[#F2B33D]/[0.06] px-4 py-3 text-sm leading-6 text-[#E9D7B0]">
              Your booking changed after this email was sent, so the old code no longer works. The current code is shown
              here.
            </p>
          ) : null}

          {booking ? (
            <BookingFacts booking={booking} />
          ) : loadingDetails ? (
            <div aria-busy="true" aria-label="Loading booking details" className="flex flex-col gap-3">
              {["70%", "55%", "80%"].map((width) => (
                <div key={width} className="booking-shimmer h-5" style={{ width }} />
              ))}
            </div>
          ) : (
            <p className="flex max-w-[540px] items-start gap-3 border border-[#F4EEE8]/15 px-4 py-3.5 text-sm leading-6 text-[#C9C0B7]">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
              {notOwner
                ? "This booking belongs to another account, so its details stay private. The code below still works at the entrance."
                : "Sign in with the account that booked to see the movie, time and seats, and to download the PDF ticket."}
            </p>
          )}

          <TicketActions booking={booking ?? null} reference={reference} signedInOwner={Boolean(booking)} notOwner={notOwner} />
        </div>

        <TicketCard booking={booking ?? null} reference={reference} payload={payload} />
      </div>
    </main>
  );
}

function TicketHeading({ reference }: { reference: string }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="font-mono text-xs uppercase tracking-[0.16em] text-primary">Ticket · {reference}</span>
      <h1 className="font-cinema-display text-[clamp(48px,7vw,104px)] font-extrabold uppercase leading-[0.84]">{TITLE}</h1>
    </div>
  );
}

function BookingFacts({ booking }: { booking: Booking }) {
  const { showtime } = booking;
  const facts = [
    { term: "Movie", value: `${showtime.movie.title} (${showtime.movie.ageRating})` },
    { term: "When", value: `${cinemaDay(showtime.startsAt, true)} · ${cinemaTime(showtime.startsAt)}` },
    { term: "Cinema", value: `${showtime.theater.name} · ${showtime.hall.name}` },
    { term: "Seats", value: booking.seats.map((seat) => seat.label).join(", ") },
  ];
  return (
    <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] border-t border-[#F4EEE8]/12">
      {facts.map((fact) => (
        <div key={fact.term} className="flex flex-col gap-1.5 border-b border-[#F4EEE8]/12 py-4">
          <dt className="font-mono text-xs uppercase tracking-[0.14em] text-[#A79E95]">{fact.term}</dt>
          <dd className="text-base">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function TicketActions({
  booking,
  reference,
  signedInOwner,
  notOwner,
}: {
  booking: Booking | null;
  reference: string;
  signedInOwner: boolean;
  notOwner: boolean;
}) {
  const showToast = useToast();
  const [downloading, setDownloading] = useState(false);
  const bookingHref = `/bookings/${reference}`;

  async function download() {
    setDownloading(true);
    try {
      await downloadTicketFile(reference, "ticket.pdf");
      showToast({ title: "Ticket downloaded", message: "Your PDF ticket is saved.", variant: "success" });
    } catch (error) {
      showToast({
        title: "Download failed",
        message: error instanceof Error ? error.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
      {signedInOwner && booking ? (
        <>
          <button type="button" onClick={() => void download()} disabled={downloading} aria-busy={downloading || undefined} className={PRIMARY}>
            <Download aria-hidden="true" className="size-[18px]" />
            {downloading ? "Preparing PDF…" : "Download ticket (PDF)"}
          </button>
          <Link href={bookingHref} className={SECONDARY}>
            <Ticket aria-hidden="true" className="size-[18px]" />
            Open booking
          </Link>
        </>
      ) : notOwner ? (
        <Link href="/my-bookings" className={SECONDARY}>
          <List aria-hidden="true" className="size-[18px]" />
          My bookings
        </Link>
      ) : (
        <Link href={`/login?returnTo=${encodeURIComponent(bookingHref)}`} className={PRIMARY}>
          Sign in for booking details
        </Link>
      )}
    </div>
  );
}

function TicketCard({ booking, reference, payload }: { booking: Booking | null; reference: string; payload: string }) {
  const showtime = booking?.showtime;
  const admits = booking?.ticket?.admits ?? null;
  const facts = showtime
    ? [
        { term: "Date", value: cinemaDay(showtime.startsAt) },
        { term: "Time", value: cinemaTime(showtime.startsAt) },
        { term: "Hall", value: showtime.hall.name.replace(/^hall\s+/i, "") },
        { term: "Cinema", value: showtime.theater.name, wide: true },
        { term: "Seats", value: booking.seats.map((seat) => seat.label).join(", ") },
      ]
    : [];

  return (
    <article
      aria-label={showtime ? `Ticket for ${showtime.movie.title}` : `Ticket ${reference}`}
      className="flex w-full max-w-[540px] flex-[1_1_340px] flex-col bg-[#F4EEE8] text-[#0D0B0A] shadow-[0_30px_60px_rgba(0,0,0,0.45)]"
    >
      {showtime ? (
        <>
          <div className="relative h-[clamp(130px,12vw,180px)]">
            <MediaImage
              image={showtime.movie.poster}
              alt={`Poster of ${showtime.movie.title}`}
              className="h-full w-full"
              preferredVariant="large"
            />
            <span className="absolute left-4 top-4 z-10 bg-[#3FBF7F] px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#0D0B0A]">
              {booking?.status === "completed" ? "Completed" : "Paid · confirmed"}
            </span>
          </div>
          <div className="flex flex-col gap-3.5 px-[clamp(20px,2.2vw,30px)] py-6">
            <h2 className="font-cinema-display text-[clamp(30px,3.3vw,46px)] font-extrabold uppercase leading-[0.9]">
              {showtime.movie.title}
            </h2>
            <dl className="grid grid-cols-3 gap-3.5">
              {facts.map((fact) => (
                <div key={fact.term} className={`flex min-w-0 flex-col gap-1 ${fact.wide ? "col-span-2" : ""}`}>
                  <dt className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B6157]">{fact.term}</dt>
                  <dd className="break-words font-cinema-display text-xl font-bold uppercase leading-none">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div aria-hidden="true" className="relative mx-[22px] h-0 border-t-2 border-dashed border-[#C9BFB4]">
            <span className="absolute -left-9 -top-3.5 size-7 rounded-full bg-background" />
            <span className="absolute -right-9 -top-3.5 size-7 rounded-full bg-background" />
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-[#C9BFB4] px-[clamp(20px,2.2vw,30px)] py-5">
          <span className="font-cinema-display text-3xl font-extrabold uppercase leading-none">Maqady</span>
          <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#6B6157]">Admission ticket</span>
        </div>
      )}
      <div className="flex flex-col items-center gap-5 px-[clamp(20px,2.2vw,30px)] pb-[26px] pt-[22px] sm:flex-row sm:flex-wrap">
        <TicketQr payload={payload} label={`QR code for booking ${reference}`} className="size-[min(240px,70vw)] shrink-0 sm:size-[180px]" />
        <div className="flex flex-[1_1_150px] flex-col items-center gap-2 text-center sm:items-start sm:text-left">
          <span className="font-mono text-xl font-bold">{reference}</span>
          <span className="text-sm leading-normal text-[#4A4038]">
            Scan at the entrance.{admits !== null ? ` Admits ${admits}.` : ""}
          </span>
        </div>
      </div>
    </article>
  );
}

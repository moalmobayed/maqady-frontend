"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { SessionEmailVerificationNotice } from "@/components/auth/email-verification-notice";
import { IconBox, isSessionError, Panel, Waking } from "@/components/booking/booking-state";
import { MediaImage } from "@/components/home/media-image";
import { AccountNav } from "@/components/profile/account-nav";
import { CalendarDays, Download, Ticket, TriangleAlert } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast-provider";
import { cinemaDay, cinemaTime, formatMoney, hallLabel } from "@/lib/booking/format";
import { downloadTicketFile, useMyBookings } from "@/lib/booking/queries";
import type { BookingStatus, MyBooking, MyBookingsTab } from "@/lib/booking/types";
import { http } from "@/lib/http/client";

const SIGN_IN_HREF = "/login?returnTo=%2Fmy-bookings";

const TABS: { id: MyBookingsTab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
];

const EMPTY: Record<MyBookingsTab, { heading: string; body: string }> = {
  upcoming: {
    heading: "No upcoming bookings",
    body: "When you book seats for a film, your tickets will appear here.",
  },
  past: {
    heading: "No past bookings",
    body: "Films you’ve booked will move here once the show has ended.",
  },
};

const STATUS: Record<BookingStatus, { label: string; className: string }> = {
  confirmed: { label: "Confirmed", className: "border-[#3FBF7F]/50 bg-[#3FBF7F]/10 text-[#7FE0AE]" },
  completed: { label: "Completed", className: "border-white/20 bg-white/[0.04] text-white/70" },
  refunded: { label: "Refunded", className: "border-[#6FA8FF]/45 bg-[#6FA8FF]/10 text-[#A9CBFF]" },
  failed: { label: "Payment failed", className: "border-[#FF6B5E]/45 bg-[#FF6B5E]/10 text-[#FF9C93]" },
  held: { label: "Pending", className: "border-[#F2B33D]/45 bg-[#F2B33D]/10 text-[#F5C76B]" },
  abandoned: { label: "Expired", className: "border-white/20 bg-white/[0.04] text-white/60" },
};

type FileKind = "ticket.pdf" | "calendar.ics";

const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap px-3 text-[13px] font-semibold transition disabled:cursor-wait disabled:opacity-60 sm:px-4 sm:text-sm";
const PRIMARY = `${BUTTON} bg-primary font-bold text-primary-foreground hover:bg-accent`;
const SECONDARY = `${BUTTON} border border-white/25 text-white hover:bg-white/5`;

/** My bookings: the account sidebar, then the Upcoming and Past tabs of the customer's bookings. */
export function MyBookingsPage() {
  const [tab, setTab] = useState<MyBookingsTab>("upcoming");
  const [counts, setCounts] = useState<Record<MyBookingsTab, number> | null>(null);
  const tabRefs = useRef<Record<MyBookingsTab, HTMLButtonElement | null>>({ upcoming: null, past: null });
  const query = useMyBookings(tab);
  const latestCounts = query.data?.pages[0]?.tabCounts ?? null;
  const signedOut = isSessionError(query.error);

  // Keep the last counts on the tab labels while the other tab loads.
  if (latestCounts && (latestCounts.upcoming !== counts?.upcoming || latestCounts.past !== counts?.past)) {
    setCounts(latestCounts);
  }

  // The session cookie is there but the API refused it: end it first, or the sign-in page
  // would see the stale cookie and send the visitor straight back here.
  useEffect(() => {
    if (!signedOut) return;
    void http
      .post("/api/auth/logout", undefined, { validateStatus: () => true })
      .catch(() => undefined)
      .finally(() => window.location.replace(SIGN_IN_HREF));
  }, [signedOut]);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next: MyBookingsTab =
      event.key === "Home" ? "upcoming" : event.key === "End" ? "past" : tab === "upcoming" ? "past" : "upcoming";
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  const bookings = query.data?.pages.flatMap((page) => page.items) ?? [];

  let content;
  if (query.isPending || signedOut) {
    content = <ListSkeleton />;
  } else if (query.isError && bookings.length === 0) {
    content = (
      <Panel
        role="alert"
        tone="error"
        icon={
          <IconBox color="#FF6B5E">
            <TriangleAlert aria-hidden="true" className="size-7" />
          </IconBox>
        }
        heading="Couldn’t load bookings"
        body="Your bookings and tickets are safe. Check your connection and try again."
        actions={[{ label: "Try again", onClick: () => void query.refetch() }]}
      />
    );
  } else if (bookings.length === 0) {
    content = (
      <Panel
        role="status"
        tone="neutral"
        icon={
          <IconBox color="#A79E95">
            <Ticket aria-hidden="true" className="size-7" />
          </IconBox>
        }
        heading={EMPTY[tab].heading}
        body={EMPTY[tab].body}
        actions={[{ label: "Browse movies", href: "/movies" }]}
      />
    );
  } else {
    content = (
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-4">
          {bookings.map((booking) => (
            <li key={booking.reference}>
              <BookingCard booking={booking} upcoming={tab === "upcoming"} />
            </li>
          ))}
        </ul>
        {query.isFetchNextPageError ? (
          <p role="alert" className="text-sm text-[#FF9C93]">
            We couldn’t load more bookings. Please try again.
          </p>
        ) : null}
        {query.hasNextPage ? (
          <button
            type="button"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
            aria-busy={query.isFetchingNextPage || undefined}
            className={`${SECONDARY} self-center px-8`}
          >
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 pb-16 pt-28 sm:px-8 lg:px-12">
      <div className="grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <AccountNav active="bookings" />

        <div className="min-w-0 space-y-8">
          <SessionEmailVerificationNotice />
          <header>
            <h1 className="font-cinema-display text-3xl font-bold uppercase text-white sm:text-5xl">My bookings</h1>
            <p className="mt-1 text-sm text-white/50">Your tickets, upcoming shows and booking history.</p>
          </header>

          <div role="tablist" aria-label="Bookings" className="flex border-b border-white/10">
            {TABS.map(({ id, label }) => {
              const selected = id === tab;
              return (
                <button
                  key={id}
                  ref={(element) => {
                    tabRefs.current[id] = element;
                  }}
                  type="button"
                  role="tab"
                  id={`bookings-tab-${id}`}
                  aria-selected={selected}
                  aria-controls="bookings-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setTab(id)}
                  onKeyDown={onTabKeyDown}
                  className={`-mb-px flex min-h-12 items-center gap-2 border-b-2 px-4 text-sm font-semibold uppercase tracking-[0.12em] transition sm:px-6 ${
                    selected ? "border-primary text-white" : "border-transparent text-white/50 hover:text-white"
                  }`}
                >
                  {label}
                  {counts ? (
                    <span
                      className={`min-w-6 px-1.5 py-0.5 text-center font-mono text-xs ${
                        selected ? "bg-primary text-primary-foreground" : "bg-white/10 text-white/70"
                      }`}
                    >
                      {counts[id]}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div id="bookings-panel" role="tabpanel" aria-labelledby={`bookings-tab-${tab}`}>
            {content}
          </div>
        </div>
      </div>
    </main>
  );
}

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading bookings" className="flex flex-col gap-4">
      <Waking />
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          aria-hidden="true"
          className="grid grid-cols-[84px_minmax(0,1fr)] gap-4 border border-white/10 p-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-6 sm:p-5"
        >
          <div className="booking-shimmer aspect-[2/3] w-full" />
          <div className="flex flex-col gap-3">
            <div className="booking-shimmer h-6 w-24" />
            <div className="booking-shimmer h-8 w-3/4" />
            <div className="booking-shimmer h-4 w-2/3" />
            <div className="booking-shimmer h-4 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function BookingCard({ booking, upcoming }: { booking: MyBooking; upcoming: boolean }) {
  const showToast = useToast();
  const [downloading, setDownloading] = useState<FileKind | null>(null);
  const { showtime, reference } = booking;
  const status = STATUS[booking.status];
  const hasTicket = booking.status === "confirmed" || booking.status === "completed";
  const titleId = `booking-${reference}-title`;

  async function download(kind: FileKind) {
    setDownloading(kind);
    try {
      await downloadTicketFile(reference, kind);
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

  const facts: { term: string; value: string; mono?: boolean }[] = [
    { term: "Date", value: cinemaDay(showtime.cinemaDate, true) },
    { term: "Time", value: `${cinemaTime(showtime.startsAt)} – ${cinemaTime(showtime.endsAt)}` },
    { term: "Cinema", value: hallLabel(showtime) },
  ];
  if (booking.seatLabels.length > 0) {
    facts.push({ term: booking.seatCount === 1 ? "Seat" : "Seats", value: booking.seatLabels.join(", ") });
  }
  facts.push({ term: "Booking", value: reference, mono: true });
  facts.push(
    booking.refund
      ? { term: "Refunded", value: `${formatMoney(booking.refund.amount)} · ${cinemaDay(booking.refund.refundedAt)}` }
      : { term: "Total", value: formatMoney(booking.total) },
  );

  return (
    <article
      aria-labelledby={titleId}
      className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-4 gap-y-4 border border-white/10 bg-white/[0.02] p-4 sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-x-6 sm:p-5"
    >
      <MediaImage
        image={showtime.movie.poster}
        alt={showtime.movie.poster?.alt || `Poster for ${showtime.movie.title}`}
        className="aspect-[2/3] w-full self-start"
        preferredVariant="small"
        fallbackLabel={showtime.movie.title}
      />

      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`border px-2 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${status.className}`}>
            {status.label}
          </span>
          {booking.channel === "counter" ? (
            <span className="text-xs uppercase tracking-[0.12em] text-white/45">Box office</span>
          ) : null}
          {showtime.movie.ageRating ? (
            <span className="border border-white/15 px-1.5 py-0.5 text-[11px] font-semibold text-white/60">
              {showtime.movie.ageRating}
            </span>
          ) : null}
        </div>
        <h2
          id={titleId}
          dir="auto"
          className="font-cinema-display break-words text-2xl font-bold uppercase leading-none text-white sm:text-3xl"
        >
          {showtime.movie.title}
        </h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
          {facts.map((fact) => (
            <div key={fact.term} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/45">{fact.term}</dt>
              <dd className={`break-words text-white/90 ${fact.mono ? "font-mono" : ""}`}>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {hasTicket ? (
        <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:col-start-2 sm:flex sm:flex-wrap">
          <Link href={`/bookings/${reference}`} className={`${PRIMARY} col-span-2`}>
            <Ticket aria-hidden="true" className="size-4" />
            View ticket
          </Link>
          <button
            type="button"
            onClick={() => void download("ticket.pdf")}
            disabled={downloading !== null}
            aria-busy={downloading === "ticket.pdf" || undefined}
            className={`${SECONDARY} ${upcoming ? "" : "col-span-2"}`}
          >
            <Download aria-hidden="true" className="size-4" />
            {downloading === "ticket.pdf" ? "Preparing…" : "Download PDF"}
          </button>
          {upcoming ? (
            <button
              type="button"
              onClick={() => void download("calendar.ics")}
              disabled={downloading !== null}
              aria-busy={downloading === "calendar.ics" || undefined}
              className={SECONDARY}
            >
              <CalendarDays aria-hidden="true" className="size-4" />
              Add to calendar
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

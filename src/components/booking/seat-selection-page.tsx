"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CircleAlert, X } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast-provider";
import { useAuthSessionQuery } from "@/lib/auth/queries";
import { compareSeatLabels, formatMoney, ZONE_NAMES } from "@/lib/booking/format";
import { useCreateHold, useSeatPage, useSeatSnapshot, type Clocked } from "@/lib/booking/queries";
import { readHold, readSelection, saveHold, saveSelection } from "@/lib/booking/selection";
import type { NotBookableReason, SeatPage, SeatSnapshot } from "@/lib/booking/types";
import { ApiError } from "@/lib/http/client";
import { BOOKING_PAGE, BookingHeader } from "./booking-header";
import { BookingState } from "./booking-state";
import { useServerNow } from "./hold-timer";
import { buildRows, SeatMap, type MapSeat } from "./seat-map";

const TITLE = "Choose your seats";

const NOT_BOOKABLE: Record<NotBookableReason, string> = {
  cancelled: "This showtime was cancelled. Pick another time or cinema.",
  started: "Showtimes that have started can’t be booked. Pick a later time.",
  sales_paused: "This cinema has paused ticket sales for now. Pick another cinema.",
  movie_unavailable: "This movie is no longer showing here.",
  hall_unavailable: "This hall isn’t available for this showtime. Pick another time.",
};

function showtimesHref(page: SeatPage): string {
  return `/movies/${page.movie.id}#showtimes`;
}

function plural(labels: string[]): string {
  return labels.length === 1
    ? `${labels[0]} was just taken by someone else`
    : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]} were just taken by someone else`;
}

/** Step 02: the live seat map for one showtime. */
export function SeatSelectionPage({ showtimeId }: { showtimeId: number }) {
  const pageQuery = useSeatPage(showtimeId);
  const snapshotQuery = useSeatSnapshot(showtimeId, pageQuery.isSuccess);

  if (pageQuery.isError) {
    if (pageQuery.error instanceof ApiError && pageQuery.error.status === 404) {
      return (
        <BookingState
          kind="empty"
          title={TITLE}
          heading="Showtime not found"
          body="This showtime isn’t on sale. Pick another time or cinema."
          action={{ label: "Browse movies", href: "/movies" }}
        />
      );
    }
    return <BookingState kind="error" title={TITLE} error={pageQuery.error} onRetry={() => void pageQuery.refetch()} />;
  }
  if (snapshotQuery.isError && !snapshotQuery.data) {
    return (
      <BookingState kind="error" title={TITLE} error={snapshotQuery.error} onRetry={() => void snapshotQuery.refetch()} />
    );
  }
  if (!pageQuery.data || !snapshotQuery.data) return <BookingState kind="loading" title={TITLE} />;

  return (
    <SeatPicker
      page={pageQuery.data}
      snapshot={snapshotQuery.data}
      snapshotVersion={snapshotQuery.dataUpdatedAt}
      refreshSeats={() => void snapshotQuery.refetch()}
      refreshPage={() => void pageQuery.refetch()}
    />
  );
}

function SeatPicker({
  page,
  snapshot,
  snapshotVersion,
  refreshSeats,
  refreshPage,
}: {
  page: SeatPage;
  snapshot: Clocked<SeatSnapshot>;
  snapshotVersion: number;
  refreshSeats: () => void;
  refreshPage: () => void;
}) {
  const router = useRouter();
  const showToast = useToast();
  const auth = useAuthSessionQuery();
  const createHold = useCreateHold(page.id);
  const signedIn = auth.data?.authenticated === true && auth.data.kind === "customer";

  // This tab's own live hold on this showtime (made before going on to sign in or checkout):
  // its seats show as this visitor's selection, not as "being booked" by someone else.
  const [ownHold] = useState(() => {
    const hold = readHold();
    return hold && hold.showtimeId === page.id ? hold : null;
  });
  const [selection, setSelection] = useState<string[]>(() => {
    const stored = readSelection(page.id);
    return stored.length > 0 ? stored : (ownHold?.seats ?? []);
  });
  // Seats the API refused on "Continue" (SEAT_TAKEN), until the next snapshot shows them.
  const [refused, setRefused] = useState<{ labels: string[]; version: number } | null>(null);
  const [continueError, setContinueError] = useState<string | null>(null);

  const serverNow = useServerNow(snapshot.clockOffsetMs, 5000);
  const ownSeats = new Set(ownHold?.seats ?? []);
  const taken = new Map<string, "booked" | "held">();
  for (const seat of snapshot.seats) {
    if (seat.state === "booked") taken.set(seat.label, "booked");
    else if (!ownSeats.has(seat.label) && (seat.heldUntil === null || Date.parse(seat.heldUntil) > serverNow)) {
      taken.set(seat.label, "held");
    }
  }
  if (refused && refused.version === snapshotVersion) {
    for (const label of refused.labels) if (!taken.has(label)) taken.set(label, "held");
  }

  const allRows = buildRows(page, (label) => taken.get(label) ?? "available", new Set(selection));
  const seatsByLabel = new Map(
    allRows.flatMap((row) => row.cells.flatMap((cell) => (cell.kind === "seat" ? [[cell.seat.label, cell.seat] as const] : []))),
  );
  const lost = selection.filter((label) => taken.has(label));
  const chosen = selection
    .filter((label) => !taken.has(label) && seatsByLabel.has(label))
    .sort(compareSeatLabels);
  const chosenSeats = chosen.map((label) => seatsByLabel.get(label)!);
  const total = chosenSeats.reduce((sum, seat) => sum + seat.price.amount, 0);
  const currency = page.fromPrice.currency;
  const max = page.maxSeatsPerHold;

  function update(next: string[]) {
    setSelection(next);
    saveSelection(page.id, next);
    setContinueError(null);
  }

  function toggle(seat: MapSeat) {
    if (chosen.includes(seat.label)) {
      update(chosen.filter((label) => label !== seat.label));
      return;
    }
    if (chosen.length >= max) {
      showToast({ title: "Seat limit reached", message: `You can book up to ${max} seats at a time.`, variant: "info" });
      return;
    }
    update([...chosen, seat.label]);
  }

  function onContinue() {
    if (chosen.length === 0 || createHold.isPending) return;
    setContinueError(null);
    createHold.mutate(chosen, {
      onSuccess: (booking) => {
        saveSelection(page.id, chosen);
        saveHold({ reference: booking.reference, showtimeId: page.id, seats: chosen });
        router.push(
          booking.owner === "customer"
            ? `/bookings/${booking.reference}/checkout`
            : `/bookings/${booking.reference}/sign-in`,
        );
      },
      onError: (error) => {
        const code = error instanceof ApiError ? error.code : null;
        if (code === "SEAT_TAKEN") {
          const labels = error instanceof ApiError && Array.isArray(error.details?.seats) ? (error.details.seats as string[]) : [];
          setRefused({ labels, version: snapshotVersion });
          refreshSeats();
          return;
        }
        if (code === "SHOWTIME_NOT_BOOKABLE") {
          refreshPage();
          setContinueError("This showtime can’t be booked any more. Pick another time or cinema.");
          return;
        }
        if (code === "PAYMENT_IN_PROGRESS") {
          setContinueError("Your last payment is still being confirmed. Wait a few seconds for its result, then try again.");
          return;
        }
        if (code === "ACCOUNT_BLOCKED") {
          setContinueError("This account is blocked. If you think this is a mistake, contact support@maqady.eg.");
          return;
        }
        if (error instanceof ApiError && error.status === 429) {
          setContinueError("Too many tries in a short time. Wait a minute, then try again.");
          return;
        }
        setContinueError(error instanceof Error ? error.message : "We couldn’t hold your seats. Please try again.");
      },
    });
  }

  if (snapshot.soldOut && chosen.length === 0 && ownSeats.size === 0) {
    return (
      <BookingState
        kind="empty"
        title={TITLE}
        heading="This showtime is sold out"
        body="Every seat is taken. Pick another time or cinema."
        action={{ label: "Other showtimes", href: showtimesHref(page) }}
      />
    );
  }

  return (
    <main className="flex flex-1 flex-col text-[#F4EEE8]">
      <BookingHeader title={TITLE} step={1} showtime={page} back={{ label: "Back to showtimes", href: showtimesHref(page) }} />

      {!page.bookable && page.notBookableReason ? (
        <div className={`${BOOKING_PAGE} mt-5`}>
          <div role="status" className="flex flex-wrap items-center gap-3 border border-[#F2B33D]/45 bg-[#F2B33D]/[0.06] px-4 py-4">
            <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-[#F2B33D]" />
            <span className="flex-[1_1_240px] text-[15px] leading-normal text-[#E9D7B0]">{NOT_BOOKABLE[page.notBookableReason]}</span>
          </div>
        </div>
      ) : null}

      {lost.length > 0 ? (
        <div className={`${BOOKING_PAGE} mt-5`}>
          <div
            role="alert"
            className="booking-motion flex animate-[booking-shake_.4s_ease_both] flex-wrap items-center gap-x-4 gap-y-3 border border-[#FF6B5E]/55 bg-[#FF6B5E]/[0.08] px-[18px] py-4"
          >
            <CircleAlert aria-hidden="true" className="size-[22px] shrink-0 text-[#FF6B5E]" />
            <span className="flex flex-[1_1_260px] flex-col gap-1">
              <span className="font-cinema-display text-[22px] font-extrabold uppercase leading-[1.05]">{plural(lost)}</span>
              <span className="text-sm leading-normal text-[#FFC9C2]">
                We removed {lost.length === 1 ? "it" : "them"} from your selection.
                {chosen.length > 0 ? " Your other seats are still yours." : ""} Pick another seat to continue.
              </span>
            </span>
            <button
              type="button"
              onClick={() => update(chosen)}
              className="h-11 border border-[#F4EEE8]/30 bg-transparent px-4 text-sm font-semibold text-[#F4EEE8]"
            >
              OK
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-[clamp(16px,2vw,28px)] w-full md:mx-auto md:max-w-[1440px] md:px-8 lg:px-14">
        <SeatMap page={page} rows={allRows} liveLabel="Live · seat map updates as others book" onToggle={toggle} />
      </div>

      <div className={`${BOOKING_PAGE} sticky bottom-0 z-20 mb-[clamp(24px,3.9vw,56px)] mt-4`}>
        <section
          aria-label="Your seats and total"
          className="flex flex-wrap items-center gap-x-4 gap-y-3 border border-[#F4EEE8]/12 bg-[#171412] p-4 shadow-[0_-16px_32px_rgba(13,11,10,0.85)] sm:gap-x-7 sm:gap-y-4 sm:pl-7"
        >
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A79E95]">
              Your seats · <span aria-live="polite">{chosen.length} of {max}</span>
            </h2>
            <ul className="flex gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
              {chosenSeats.map((seat) => (
                <li key={seat.label} className="flex h-11 shrink-0 items-center gap-2.5 bg-[#221D1A] pl-3 pr-1">
                  <span className="font-cinema-display text-[21px] font-extrabold leading-none">{seat.label}</span>
                  <span className="text-xs text-[#A79E95]">
                    {ZONE_NAMES[seat.zone]} · {formatMoney(seat.price)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove seat ${seat.label}`}
                    onClick={() => toggle(seat)}
                    className="flex size-9 items-center justify-center border-0 bg-[#2E2724] text-[#F4EEE8]"
                  >
                    <X aria-hidden="true" className="size-[15px]" />
                  </button>
                </li>
              ))}
              {chosen.length === 0 ? (
                <li className="flex h-11 items-center text-sm text-[#A79E95]">
                  Choose seats on the map. Up to {max} per booking.
                </li>
              ) : null}
            </ul>
          </div>
          <div className="flex flex-col items-start gap-1 sm:items-end sm:gap-1.5">
            <span className="text-xs text-[#A79E95]">Total</span>
            <span aria-live="polite" className="font-cinema-display text-[clamp(28px,3.2vw,46px)] font-extrabold leading-none">
              {formatMoney({ amount: total, currency })}
            </span>
          </div>
          {chosen.length > 0 && page.bookable ? (
            <button
              type="button"
              onClick={onContinue}
              disabled={createHold.isPending}
              aria-busy={createHold.isPending || undefined}
              className="flex h-[52px] flex-[1_1_150px] items-center justify-center gap-2.5 bg-primary text-base font-bold sm:h-[60px] sm:max-w-[260px]"
            >
              {createHold.isPending ? (
                <>
                  <span aria-hidden="true" className="size-[18px] animate-spin rounded-full border-2 border-[#0D0B0A]/30 border-t-[#0D0B0A]" />
                  Holding seats…
                </>
              ) : (
                <>
                  {signedIn ? "Continue to checkout" : "Continue"}
                  <ArrowRight aria-hidden="true" className="size-[18px]" />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="h-[52px] flex-[1_1_150px] border-0 bg-[#2A2420] text-base font-bold text-[#8F867E] sm:h-[60px] sm:max-w-[260px]"
            >
              {page.bookable ? "Select a seat" : "Not on sale"}
            </button>
          )}
          {continueError ? (
            <p role="alert" className="flex w-full items-start gap-2 text-sm text-[#FF6B5E]">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {continueError}
            </p>
          ) : null}
          <span className="hidden w-full text-xs text-[#8F867E] sm:block">
            {signedIn
              ? `Seats are held for ${page.holdMinutes}:00 once you continue.`
              : `Next, sign in or create an account. Seats are held for ${page.holdMinutes}:00 once you continue.`}
          </span>
        </section>
      </div>
    </main>
  );
}

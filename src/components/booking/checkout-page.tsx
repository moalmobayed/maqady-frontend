"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CircleX, CreditCard, ShieldCheck, Smartphone, UserRound } from "@/components/ui/icons";
import { formatMoney } from "@/lib/booking/format";
import { bookingKeys, clocked, useBooking, usePay } from "@/lib/booking/queries";
import { clearBooking, readHold } from "@/lib/booking/selection";
import {
  brandOf,
  cardDigits,
  formatCardNumber,
  formatExpiry,
  TEST_CARDS,
  validateCard,
  type CardErrors,
} from "@/lib/booking/test-cards";
import type { PaymentMethod, PaymentToken } from "@/lib/booking/types";
import { ApiError } from "@/lib/http/client";
import { BOOKING_PAGE, BookingHeader } from "./booking-header";
import { BookingState } from "./booking-state";
import { BookingSummaryHead, SeatLines } from "./booking-summary";
import { HoldExpired, useBackToSeats } from "./hold-expired";
import { HoldTimer, secondsLeft, useServerNow } from "./hold-timer";

const TITLE = "Checkout";
const HOLD_SECONDS = 300;
/** How often a processing payment is asked for its result. */
const CONFIRM_POLL_MS = 2000;

type Alert = { kind: "cancelled" | "error"; title: string; body: string };

const METHODS: { key: PaymentMethod; label: string; sub: string }[] = [
  { key: "card", label: "Card", sub: "Visa, Mastercard or Meeza" },
  { key: "wallet", label: "Apple Pay / Google Pay", sub: "Confirm on your phone" },
];

function checkoutSeatsHref(): string {
  const hold = readHold();
  return hold ? `/showtimes/${hold.showtimeId}/seats` : "/movies";
}

/** Step 03: pay for the held seats before the hold runs out. */
export function CheckoutPage({ reference, email }: { reference: string; email: string | null }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const ids = useId();
  const [paying, setPaying] = useState(false);
  const bookingQuery = useBooking(reference, {
    refetchInterval: (booking) => (booking?.paymentStatus === "processing" || paying ? CONFIRM_POLL_MS : false),
  });
  const booking = bookingQuery.data;
  const pay = usePay(reference);
  const backToSeats = useBackToSeats(booking, "/movies");
  const serverNow = useServerNow(booking?.clockOffsetMs ?? 0);

  const [method, setMethod] = useState<PaymentMethod>("card");
  const [card, setCard] = useState({ number: "", expiry: "", cvc: "" });
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const [alert, setAlert] = useState<Alert | null>(null);
  const [declineSeen, setDeclineSeen] = useState(true);
  const [expired, setExpired] = useState(false);
  const [sessionLost, setSessionLost] = useState(false);
  const [gone, setGone] = useState(false);
  // The Idempotency-Key of the last press of Pay, kept only while that press may be retried.
  const retryKey = useRef<string | null>(null);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);

  const confirmed = booking?.status === "confirmed" || booking?.status === "completed";
  useEffect(() => {
    if (!booking || !confirmed) return;
    clearBooking(booking.showtime.id);
    router.replace(`/bookings/${reference}`);
  }, [booking, confirmed, reference, router]);

  if (sessionLost || (bookingQuery.error instanceof ApiError && bookingQuery.error.status === 401)) {
    return <BookingState kind="session" title={TITLE} returnTo={`/bookings/${reference}/checkout`} />;
  }
  if (gone || (bookingQuery.error instanceof ApiError && bookingQuery.error.status === 404)) {
    return (
      <BookingState
        kind="empty"
        title={TITLE}
        heading="Nothing to pay for"
        body="Your seat hold has ended. Choose seats again to continue."
        action={{ label: "Choose seats", href: booking ? `/showtimes/${booking.showtime.id}/seats` : checkoutSeatsHref() }}
      />
    );
  }
  if (bookingQuery.isError && !booking) {
    return <BookingState kind="error" title={TITLE} error={bookingQuery.error} onRetry={() => void bookingQuery.refetch()} />;
  }
  if (!booking) return <BookingState kind="loading" title={TITLE} />;
  if (booking.owner !== "customer") {
    // A guest hold: sign in first, which claims it.
    return (
      <BookingState
        kind="empty"
        title={TITLE}
        heading="Sign in to pay"
        body="Your seats are held. Sign in or create an account to pay for them."
        action={{ label: "Sign in", href: `/bookings/${reference}/sign-in` }}
      />
    );
  }

  const processing = booking.paymentStatus === "processing";
  const confirming = processing || paying || confirmed;
  const seconds = secondsLeft(booking.holdExpiresAt, serverNow);
  const holdEnded =
    expired || booking.status === "abandoned" || booking.status === "failed" || (booking.status === "held" && seconds <= 0 && !processing);
  const showDeclined = !declineSeen && booking.paymentStatus === "declined";
  const otherMethod = method === "card" ? "Apple Pay / Google Pay" : "a card";
  const total = formatMoney(booking.total);

  function chooseMethod(next: PaymentMethod) {
    if (pay.isPending) return;
    setMethod(next);
    setDeclineSeen(true);
    setAlert(null);
    retryKey.current = null;
  }

  function onRadioKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + METHODS.length) % METHODS.length;
    chooseMethod(METHODS[next].key);
    radios.current[next]?.focus();
  }

  function submitPayment() {
    if (pay.isPending || !booking) return;
    let token: PaymentToken;
    if (method === "card") {
      const result = validateCard(card, new Date());
      setCardErrors(result.errors);
      if (!result.token) return;
      token = result.token;
    } else {
      token = "sim_wallet_apple_pay";
    }
    const key = retryKey.current ?? crypto.randomUUID();
    retryKey.current = key;
    setAlert(null);
    setDeclineSeen(true);
    pay.mutate(
      { method, token, key },
      {
        onSuccess: ({ payment, booking: after }) => {
          retryKey.current = null;
          queryClient.setQueryData(bookingKeys.booking(reference), clocked(after));
          if (payment.status === "succeeded") {
            setPaying(true);
            clearBooking(after.showtime.id);
            router.push(`/bookings/${reference}`);
          } else if (payment.status === "declined" || payment.status === "processing") {
            setDeclineSeen(false);
          } else {
            setAlert({
              kind: "cancelled",
              title: "Payment cancelled",
              body: "You closed your wallet, so nothing was charged. Your seats are still held. Try again, or pay by card.",
            });
          }
        },
        onError: (error) => {
          const status = error instanceof ApiError ? error.status : 0;
          const code = error instanceof ApiError ? error.code : null;
          if (status !== 0 && status < 500) retryKey.current = null;
          if (code === "HOLD_EXPIRED") setExpired(true);
          else if (code === "ALREADY_PAID") router.replace(`/bookings/${reference}`);
          else if (code === "PAYMENT_IN_PROGRESS") void bookingQuery.refetch();
          else if (status === 401) setSessionLost(true);
          else if (code === "NOT_FOUND") setGone(true);
          else if (code === "SHOWTIME_NOT_BOOKABLE") {
            setAlert({
              kind: "error",
              title: "This showtime can’t be booked now",
              body: "It started, was cancelled, or the cinema paused sales. You haven’t been charged.",
            });
          } else if (status === 429) {
            setAlert({ kind: "error", title: "Too many tries", body: "Wait a minute, then try again. You haven’t been charged." });
          } else {
            setAlert({
              kind: "error",
              title: "We couldn’t reach the payment service",
              body: "You haven’t been charged. Check your connection and try again.",
            });
          }
        },
      },
    );
  }

  const cardBorder = showDeclined && method === "card" ? "border-[#FF6B5E]" : "border-[#F4EEE8]/22";
  const brand = brandOf(cardDigits(card.number));

  return (
    <main className="flex flex-1 flex-col text-[#F4EEE8]">
      <BookingHeader
        title={TITLE}
        step={2}
        showtime={booking.showtime}
        back={{ label: "Back to seats", onClick: () => void backToSeats.back(), busy: backToSeats.busy || confirming }}
      />

      {holdEnded ? (
        <HoldExpired booking={booking} totalSeconds={HOLD_SECONDS} />
      ) : confirming ? (
        <div
          role="status"
          aria-live="polite"
          className={`${BOOKING_PAGE} flex flex-col items-center gap-[18px] py-[clamp(48px,6vw,96px)] text-center`}
        >
          <span aria-hidden="true" className="size-[60px] animate-spin rounded-full border-[3px] border-[#F4EEE8]/15 border-t-[#F2601E]" />
          <h2 className="font-cinema-display text-[clamp(40px,4.4vw,60px)] font-extrabold uppercase leading-[0.92]">
            Confirming your payment
          </h2>
          <p className="max-w-[460px] text-base leading-relaxed text-[#C9C0B7]">
            {processing
              ? "Your bank is checking the payment. We’ll confirm your seats with the cinema as soon as it answers, usually within a few seconds. Please don’t close this page."
              : "Your bank approved the payment. We’re confirming your seats with the cinema, which usually takes a few seconds. Please don’t close this page."}
          </p>
        </div>
      ) : (
        <div
          className={`${BOOKING_PAGE} flex flex-wrap items-start gap-x-[clamp(32px,4.4vw,64px)] gap-y-6 pb-[clamp(56px,6.7vw,96px)] pt-[clamp(24px,3.3vw,48px)]`}
        >
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2.5 text-sm text-[#D9D1C9]">
                <UserRound aria-hidden="true" className="size-4" />
                {email ? `Signed in as ${email}` : "Signed in"}
              </span>
              <HoldTimer seconds={seconds} totalSeconds={HOLD_SECONDS} />
            </div>

            <section aria-labelledby={`${ids}-pay-with`} className="flex flex-col gap-3">
              <h2 id={`${ids}-pay-with`} className="font-cinema-display text-[clamp(28px,2.5vw,36px)] font-extrabold uppercase leading-none">
                Pay with
              </h2>
              <div role="radiogroup" aria-labelledby={`${ids}-pay-with`} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-2.5">
                {METHODS.map((item, index) => {
                  const active = method === item.key;
                  const Icon = item.key === "card" ? CreditCard : Smartphone;
                  return (
                    <button
                      key={item.key}
                      ref={(element) => {
                        radios.current[index] = element;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      tabIndex={active ? 0 : -1}
                      onClick={() => chooseMethod(item.key)}
                      onKeyDown={(event) => onRadioKey(event, index)}
                      className={`flex flex-col gap-2.5 border p-[18px] text-left text-[#F4EEE8] ${
                        active ? "border-[#F2601E] bg-[#F2601E]/[0.08]" : "border-[#F4EEE8]/20 bg-transparent"
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <Icon aria-hidden="true" className={`size-6 ${active ? "text-[#F2601E]" : "text-[#D9D1C9]"}`} />
                        <span
                          aria-hidden="true"
                          className={`flex size-5 items-center justify-center rounded-full border-2 ${active ? "border-[#F2601E]" : "border-[#F4EEE8]/40"}`}
                        >
                          <span className={`size-2.5 rounded-full ${active ? "bg-[#F2601E]" : "bg-transparent"}`} />
                        </span>
                      </span>
                      <span className="text-base font-bold">{item.label}</span>
                      <span className="text-[13px] text-[#A79E95]">{item.sub}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {showDeclined || alert ? (
              <div
                role="alert"
                className="booking-motion flex animate-[booking-shake_.4s_ease_both] flex-wrap gap-3.5 border border-[#FF6B5E]/55 bg-[#FF6B5E]/[0.08] px-5 py-[18px]"
              >
                <CircleX aria-hidden="true" className="size-6 shrink-0 text-[#FF6B5E]" />
                <div className="flex flex-[1_1_260px] flex-col gap-1.5">
                  <span className="font-cinema-display text-2xl font-extrabold uppercase leading-none">
                    {showDeclined ? "Payment declined" : alert?.title}
                  </span>
                  <span className="text-[15px] leading-normal text-[#FFC9C2]">
                    {showDeclined
                      ? `Your bank didn’t approve it and you haven’t been charged. Your seats are still held. Try again, or switch to ${otherMethod}.`
                      : alert?.body}
                  </span>
                  <div className="flex flex-wrap gap-2 pt-1.5">
                    <button type="button" onClick={submitPayment} className="h-11 bg-primary px-4 text-sm font-bold">
                      Try again
                    </button>
                    <button
                      type="button"
                      onClick={() => chooseMethod(method === "card" ? "wallet" : "card")}
                      className="h-11 border border-[#F4EEE8]/30 bg-transparent px-4 text-sm font-semibold text-[#F4EEE8]"
                    >
                      Use {otherMethod}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {method === "card" ? (
              <section aria-label="Card details" className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${ids}-number`} className="text-sm font-semibold">
                    Card number
                  </label>
                  <div className={`flex h-14 items-center justify-between gap-3 border bg-[#120F0D] px-4 ${cardErrors.number ? "border-[#FF6B5E]" : cardBorder}`}>
                    <CreditCard aria-hidden="true" className="size-[18px] shrink-0 text-[#D9D1C9]" />
                    <input
                      id={`${ids}-number`}
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="1234 1234 1234 1234"
                      value={card.number}
                      onChange={(event) => setCard((value) => ({ ...value, number: formatCardNumber(event.target.value) }))}
                      aria-invalid={cardErrors.number ? true : undefined}
                      aria-describedby={cardErrors.number ? `${ids}-number-error` : undefined}
                      className="h-full min-w-0 flex-1 border-0 bg-transparent font-mono text-base text-[#F4EEE8] outline-none placeholder:text-[#F4EEE8]/40"
                    />
                    <span aria-hidden="true" className="flex shrink-0 gap-[5px]">
                      {(["visa", "mastercard", "meeza"] as const).map((mark) => (
                        <span
                          key={mark}
                          className={`px-1.5 py-1 text-[10px] font-extrabold leading-none ${
                            brand === mark
                              ? "bg-[#F4EEE8] text-[#1A1F71]"
                              : "border border-[#F4EEE8]/25 text-[#A79E95]"
                          } ${mark === "visa" ? "italic" : ""}`}
                        >
                          {mark === "visa" ? "VISA" : mark === "mastercard" ? "MC" : "MEEZA"}
                        </span>
                      ))}
                    </span>
                  </div>
                  {cardErrors.number ? (
                    <span id={`${ids}-number-error`} className="text-sm text-[#FF6B5E]">
                      {cardErrors.number}
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="flex flex-col gap-2">
                    <label htmlFor={`${ids}-expiry`} className="text-sm font-semibold">
                      Expiry
                    </label>
                    <input
                      id={`${ids}-expiry`}
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM / YY"
                      value={card.expiry}
                      onChange={(event) => setCard((value) => ({ ...value, expiry: formatExpiry(event.target.value) }))}
                      aria-invalid={cardErrors.expiry ? true : undefined}
                      aria-describedby={cardErrors.expiry ? `${ids}-expiry-error` : undefined}
                      className={`h-14 min-w-0 border bg-[#120F0D] px-4 font-mono text-base text-[#F4EEE8] outline-none placeholder:text-[#F4EEE8]/40 ${
                        cardErrors.expiry ? "border-[#FF6B5E]" : cardBorder
                      }`}
                    />
                    {cardErrors.expiry ? (
                      <span id={`${ids}-expiry-error`} className="text-sm text-[#FF6B5E]">
                        {cardErrors.expiry}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label htmlFor={`${ids}-cvc`} className="text-sm font-semibold">
                      CVC
                    </label>
                    <input
                      id={`${ids}-cvc`}
                      type="password"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      maxLength={4}
                      placeholder="•••"
                      value={card.cvc}
                      onChange={(event) => setCard((value) => ({ ...value, cvc: event.target.value.replace(/\D/g, "").slice(0, 4) }))}
                      aria-invalid={cardErrors.cvc ? true : undefined}
                      aria-describedby={cardErrors.cvc ? `${ids}-cvc-error` : undefined}
                      className={`h-14 min-w-0 border bg-[#120F0D] px-4 font-mono text-base tracking-[0.2em] text-[#F4EEE8] outline-none placeholder:text-[#F4EEE8]/40 ${
                        cardErrors.cvc ? "border-[#FF6B5E]" : cardBorder
                      }`}
                    />
                    {cardErrors.cvc ? (
                      <span id={`${ids}-cvc-error`} className="text-sm text-[#FF6B5E]">
                        {cardErrors.cvc}
                      </span>
                    ) : null}
                  </div>
                </div>
                <span className="flex items-start gap-2.5 text-[13px] leading-normal text-[#A79E95]">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 size-[15px] shrink-0" />
                  Card details go straight to the payment provider over an encrypted connection. Maqady never sees or stores
                  them.
                </span>
                <p className="font-mono text-xs leading-relaxed text-[#6E655E]">
                  Test mode · {TEST_CARDS.filter((item) => ["sim_card_visa", "sim_card_declined", "sim_card_slow"].includes(item.token))
                    .map((item) => `${formatCardNumber(item.number)} ${item.note}`)
                    .join(" · ")}{" "}
                  · any future expiry and CVC
                </p>
              </section>
            ) : (
              <section className="flex flex-col gap-2.5 border border-[#F4EEE8]/12 p-5">
                <span className="text-base font-bold">Apple Pay or Google Pay</span>
                <span className="text-sm leading-normal text-[#C9C0B7]">
                  Your wallet opens to confirm. Nothing is charged until you approve it on your device.
                </span>
              </section>
            )}
          </div>

          <aside
            aria-label="Order summary"
            className="flex w-full flex-[1_1_360px] flex-col gap-4 border border-[#F4EEE8]/12 bg-[#171412] p-6 lg:max-w-[440px]"
          >
            <BookingSummaryHead booking={booking} detail="full" />
            <div className="border-t border-[#F4EEE8]/12 pt-3.5">
              <SeatLines booking={booking} className="text-[15px]" />
            </div>
            <div className="flex items-baseline justify-between border-t border-[#F4EEE8]/12 pt-3.5">
              <span className="font-semibold">Total</span>
              <span className="font-cinema-display text-[clamp(40px,3.6vw,52px)] font-extrabold leading-none">{total}</span>
            </div>
            <button
              type="button"
              onClick={submitPayment}
              disabled={pay.isPending}
              aria-busy={pay.isPending || undefined}
              className="flex h-[62px] items-center justify-center gap-2.5 bg-primary text-[17px] font-bold"
            >
              {pay.isPending ? (
                <>
                  <span aria-hidden="true" className="size-[18px] animate-spin rounded-full border-2 border-[#0D0B0A]/30 border-t-[#0D0B0A]" />
                  Processing payment…
                </>
              ) : (
                <>
                  <ShieldCheck aria-hidden="true" className="size-[18px]" />
                  {method === "wallet" ? `Continue with wallet · ${total}` : `Pay ${total}`}
                </>
              )}
            </button>
            <span className="text-xs leading-normal text-[#8F867E]">
              Tickets can’t be cancelled once paid. If the cinema cancels a showtime, you’re refunded in full.
            </span>
          </aside>
        </div>
      )}
    </main>
  );
}

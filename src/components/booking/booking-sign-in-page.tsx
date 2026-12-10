"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { ArrowRight, Ban, CircleAlert, CircleX, Eye, EyeOff } from "@/components/ui/icons";
import { useAuthMutation, useAuthSessionQuery } from "@/lib/auth/queries";
import { formatMoney } from "@/lib/booking/format";
import { bookingKeys, useBooking, useClaimHold } from "@/lib/booking/queries";
import { readHold } from "@/lib/booking/selection";
import { ApiError } from "@/lib/http/client";
import { BOOKING_PAGE, BookingHeader } from "./booking-header";
import { BookingState } from "./booking-state";
import { BookingSummaryHead, SeatLines } from "./booking-summary";
import { HoldExpired, useBackToSeats } from "./hold-expired";
import { HoldTimer, secondsLeft, useServerNow } from "./hold-timer";

const TITLE = "Sign in to continue";
const HOLD_SECONDS = 300;

type Tab = "login" | "register";
type AuthAlert = { tone: "error" | "warn"; title: string; body: string; icon: "x" | "ban" | "alert" };

function seatsHref(): string {
  const hold = readHold();
  return hold ? `/showtimes/${hold.showtimeId}/seats` : "/movies";
}

/** The sign-in answer's message, turned into the design's alert. */
function authAlertFor(message: string, tab: Tab): AuthAlert {
  const lower = message.toLowerCase();
  if (lower.includes("blocked")) {
    return {
      tone: "error",
      icon: "ban",
      title: "This account is blocked",
      body: "You can’t sign in or book with it. If you think this is a mistake, contact support@maqady.eg.",
    };
  }
  if (lower.includes("too many")) {
    return { tone: "warn", icon: "alert", title: "Too many attempts", body: message };
  }
  return {
    tone: "error",
    icon: "x",
    title: tab === "register" ? "We couldn’t create your account" : "Wrong email or password",
    body: message,
  };
}

/** Step 03 for a guest: sign in or create an account while the seats stay held, then checkout. */
export function BookingSignInPage({ reference }: { reference: string }) {
  const router = useRouter();
  const bookingQuery = useBooking(reference);
  const booking = bookingQuery.data;
  const backToSeats = useBackToSeats(booking, "/movies");
  const serverNow = useServerNow(booking?.clockOffsetMs ?? 0);
  const [claimExpired, setClaimExpired] = useState(false);

  // A booking already paid for has nothing to sign in for.
  useEffect(() => {
    if (booking && (booking.status === "confirmed" || booking.status === "completed")) {
      router.replace(`/bookings/${reference}`);
    }
  }, [booking, reference, router]);

  if (bookingQuery.isError) {
    if (bookingQuery.error instanceof ApiError && bookingQuery.error.status === 404) {
      return (
        <BookingState
          kind="empty"
          title={TITLE}
          heading="Nothing to pay for"
          body="Your seat hold has ended. Choose seats again to continue."
          action={{ label: "Choose seats", href: seatsHref() }}
        />
      );
    }
    return <BookingState kind="error" title={TITLE} error={bookingQuery.error} onRetry={() => void bookingQuery.refetch()} />;
  }
  if (!booking) return <BookingState kind="loading" title={TITLE} />;
  if (booking.status !== "held") {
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

  const seconds = secondsLeft(booking.holdExpiresAt, serverNow);
  const expired = claimExpired || (seconds <= 0 && booking.paymentStatus !== "processing");

  return (
    <main className="flex flex-1 flex-col text-[#F4EEE8]">
      <BookingHeader
        title={expired ? "Checkout" : TITLE}
        step={2}
        showtime={booking.showtime}
        back={{ label: "Back to seats", onClick: () => void backToSeats.back(), busy: backToSeats.busy }}
      />
      {expired ? (
        <HoldExpired booking={booking} totalSeconds={HOLD_SECONDS} />
      ) : (
        <div
          className={`${BOOKING_PAGE} flex flex-wrap items-start gap-x-[clamp(32px,5.6vw,80px)] gap-y-8 pb-[clamp(56px,6.7vw,96px)] pt-[clamp(24px,3.3vw,48px)]`}
        >
          <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-[22px]">
            <p className="max-w-[520px] text-[clamp(16px,1.25vw,18px)] leading-relaxed text-[#C9C0B7]">
              Your seats stay held while you sign in. We’ll take you straight to checkout.
            </p>
            <section
              aria-label="Your held seats"
              className="flex max-w-[620px] flex-col gap-3.5 border border-[#F4EEE8]/12 bg-[#171412] p-[18px]"
            >
              <BookingSummaryHead
                booking={booking}
                detail="short"
                aside={<HoldTimer seconds={seconds} totalSeconds={HOLD_SECONDS} />}
              />
              <div className="flex flex-col gap-2 border-t border-[#F4EEE8]/10 pt-3 text-sm">
                <SeatLines booking={booking} />
                <div className="flex justify-between border-t border-[#F4EEE8]/[0.08] pt-2 font-bold">
                  <span>Total</span>
                  <span>{formatMoney(booking.total)}</span>
                </div>
              </div>
            </section>
          </div>
          <AccountPanel reference={reference} ownedByCustomer={booking.owner === "customer"} onExpired={() => setClaimExpired(true)} />
        </div>
      )}
    </main>
  );
}

function AccountPanel({
  reference,
  ownedByCustomer,
  onExpired,
}: {
  reference: string;
  ownedByCustomer: boolean;
  onExpired: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const ids = useId();
  const session = useAuthSessionQuery();
  const auth = useAuthMutation();
  const claim = useClaimHold();
  const [tab, setTab] = useState<Tab>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [tried, setTried] = useState(false);
  const [alert, setAlert] = useState<AuthAlert | null>(null);
  const [shake, setShake] = useState(0);

  const signedInCustomer = session.data?.authenticated === true && session.data.kind === "customer";
  const checkout = `/bookings/${reference}/checkout`;

  function goToCheckout() {
    if (ownedByCustomer) {
      router.push(checkout);
      return;
    }
    claim.mutate(reference, {
      onSuccess: (booking) => {
        queryClient.setQueryData(bookingKeys.booking(reference), booking);
        router.push(checkout);
      },
      onError: (error) => {
        const code = error instanceof ApiError ? error.code : null;
        if (code === "HOLD_EXPIRED" || code === "NOT_FOUND") {
          onExpired();
          return;
        }
        setAlert({
          tone: "error",
          icon: "alert",
          title: "We couldn’t move your seats to your account",
          body:
            code === "PAYMENT_IN_PROGRESS"
              ? "Another payment of yours is still being confirmed. Wait a few seconds, then try again."
              : error instanceof Error
                ? error.message
                : "Please try again.",
        });
      },
    });
  }

  const isRegister = tab === "register";
  const trimmedEmail = email.trim();
  const passwordOk = password.length >= 8 && /\d/.test(password);
  const nameError = tried && isRegister && !name.trim() ? "Enter your name" : "";
  const emailError = !tried
    ? ""
    : !trimmedEmail
      ? "Enter your email address"
      : !/^\S+@\S+\.\S+$/.test(trimmedEmail)
        ? "Enter a valid email, like name@example.com"
        : "";
  const passwordError = !tried
    ? ""
    : !password
      ? "Enter your password"
      : isRegister && !passwordOk
        ? "Use at least 8 characters, including a number"
        : "";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    setAlert(null);
    const valid =
      /^\S+@\S+\.\S+$/.test(trimmedEmail) && password.length > 0 && (!isRegister || (name.trim().length > 0 && passwordOk));
    if (!valid) {
      setShake((value) => value + 1);
      return;
    }
    auth.mutate(
      isRegister
        ? { mode: "create-account", fullName: name.trim(), email: trimmedEmail, password }
        : { mode: "sign-in", email: trimmedEmail, password, rememberMe: false },
      {
        onSuccess: (signedIn) => {
          router.refresh();
          if (signedIn.kind === "staff") {
            setAlert({
              tone: "warn",
              icon: "alert",
              title: "Use a customer account",
              body: "Staff accounts can’t book tickets online. Sign out, then sign in with a customer account.",
            });
            return;
          }
          goToCheckout();
        },
        onError: (error) => {
          setAlert(authAlertFor(error.message, tab));
          setShake((value) => value + 1);
        },
      },
    );
  }

  const busy = auth.isPending || claim.isPending;
  const field = (error: string) =>
    `h-[54px] border bg-[#120F0D] px-4 text-base text-[#F4EEE8] outline-none placeholder:text-[#F4EEE8]/55 ${
      error ? "border-[#FF6B5E]" : "border-[#F4EEE8]/22"
    }`;

  if (signedInCustomer && !auth.isPending && !alert) {
    return (
      <div className="booking-motion flex max-w-[560px] flex-[1_1_420px] animate-[booking-rise_.5s_cubic-bezier(.2,.7,.2,1)_both] flex-col gap-4">
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none" stroke="#F2601E" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="32" cy="32" r="29" className="booking-motion" style={{ ["--len" as string]: 183, strokeDasharray: 183, animation: "booking-draw .6s ease both" }} />
          <path d="M20 33l8 8 16-17" className="booking-motion" style={{ ["--len" as string]: 40, strokeDasharray: 40, animation: "booking-draw .4s .5s ease both" }} />
        </svg>
        <h2 className="font-cinema-display text-[44px] font-extrabold uppercase leading-none">Signed in</h2>
        <p className="text-base leading-relaxed text-[#C9C0B7]">Your seats are still held. Next, pay to confirm them.</p>
        <button
          type="button"
          onClick={goToCheckout}
          disabled={busy}
          aria-busy={busy || undefined}
          className="flex h-[60px] items-center justify-center gap-2.5 bg-primary text-[17px] font-bold"
        >
          {busy ? "Opening checkout…" : "Go to checkout"}
          {!busy ? <ArrowRight aria-hidden="true" className="size-[18px]" /> : null}
        </button>
      </div>
    );
  }

  return (
    <div className="flex max-w-[560px] flex-[1_1_420px] flex-col gap-5">
      <div role="tablist" aria-label="Account" className="flex border-b border-[#F4EEE8]/12">
        {(
          [
            ["login", "Sign in"],
            ["register", "Create account"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${ids}-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`${ids}-panel`}
            onClick={() => {
              setTab(key);
              setTried(false);
              setAlert(null);
            }}
            className={`h-[52px] flex-1 border-0 border-b-[3px] bg-transparent font-cinema-display text-xl font-bold uppercase tracking-[0.04em] ${
              tab === key ? "border-[#F2601E] text-[#F4EEE8]" : "border-transparent text-[#A79E95]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <form
        id={`${ids}-panel`}
        role="tabpanel"
        aria-labelledby={`${ids}-tab-${tab}`}
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-4"
      >
        {alert ? (
          <div
            role="alert"
            className={`flex gap-3 border px-4 py-3.5 ${
              alert.tone === "warn" ? "border-[#F2B33D]/50 bg-[#F2B33D]/[0.08]" : "border-[#FF6B5E]/50 bg-[#FF6B5E]/[0.08]"
            }`}
          >
            <span className={alert.tone === "warn" ? "text-[#F2B33D]" : "text-[#FF6B5E]"}>
              {alert.icon === "ban" ? (
                <Ban aria-hidden="true" className="size-5" />
              ) : alert.icon === "x" ? (
                <CircleX aria-hidden="true" className="size-5" />
              ) : (
                <CircleAlert aria-hidden="true" className="size-5" />
              )}
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-[15px] font-bold">{alert.title}</span>
              <span className="text-sm leading-normal text-[#D9D1C9]">{alert.body}</span>
            </span>
          </div>
        ) : null}
        {isRegister ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`${ids}-name`} className="text-sm font-semibold">
              Full name
            </label>
            <input
              id={`${ids}-name`}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? `${ids}-name-error` : undefined}
              className={field(nameError)}
            />
            {nameError ? (
              <span id={`${ids}-name-error`} className="flex items-center gap-1.5 text-sm text-[#FF6B5E]">
                <CircleAlert aria-hidden="true" className="size-[15px]" />
                {nameError}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-col gap-2">
          <label htmlFor={`${ids}-email`} className="text-sm font-semibold">
            Email
          </label>
          <input
            id={`${ids}-email`}
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? `${ids}-email-error` : undefined}
            className={field(emailError || (alert?.icon === "x" && !isRegister ? "x" : ""))}
          />
          {emailError ? (
            <span id={`${ids}-email-error`} className="flex items-center gap-1.5 text-sm text-[#FF6B5E]">
              <CircleAlert aria-hidden="true" className="size-[15px]" />
              {emailError}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={`${ids}-password`} className="text-sm font-semibold">
            Password
          </label>
          <div
            className={`flex border bg-[#120F0D] ${
              passwordError || (alert?.icon === "x" && !isRegister) ? "border-[#FF6B5E]" : "border-[#F4EEE8]/22"
            }`}
          >
            <input
              id={`${ids}-password`}
              type={showPassword ? "text" : "password"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={`${ids}-password-help`}
              className="h-[52px] min-w-0 flex-1 border-0 bg-transparent px-4 text-base text-[#F4EEE8] outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="flex w-14 items-center justify-center border-0 border-l border-[#F4EEE8]/12 bg-transparent text-[#D9D1C9]"
            >
              {showPassword ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
            </button>
          </div>
          <span id={`${ids}-password-help`} className={`text-[13px] ${passwordError ? "text-[#FF6B5E]" : "text-[#8F867E]"}`}>
            {passwordError || "At least 8 characters, including a number."}
          </span>
        </div>
        <button
          key={shake}
          type="submit"
          disabled={busy}
          aria-busy={busy || undefined}
          className={`flex h-[60px] items-center justify-center gap-3 bg-primary text-[17px] font-bold ${
            shake > 0 ? "booking-motion animate-[booking-shake_.4s_ease]" : ""
          }`}
        >
          {busy ? (
            <>
              <span aria-hidden="true" className="size-[18px] animate-spin rounded-full border-2 border-[#0D0B0A]/30 border-t-[#0D0B0A]" />
              {claim.isPending ? "Opening checkout…" : isRegister ? "Creating account…" : "Signing in…"}
            </>
          ) : isRegister ? (
            "Create account and continue"
          ) : (
            "Sign in and continue"
          )}
        </button>
      </form>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { List, ShieldCheck, TriangleAlert } from "@/components/ui/icons";
import { ApiError } from "@/lib/http/client";
import { BOOKING_PAGE } from "./booking-header";

type Action = { label: string; href: string } | { label: string; onClick: () => void };

type StateProps =
  | { kind: "loading"; title: string }
  | { kind: "empty"; title: string; heading: string; body: string; action?: Action }
  | { kind: "error"; title: string; error?: unknown; onRetry: () => void }
  | { kind: "session"; title: string; returnTo: string }
  | { kind: "pending"; title: string; heading: string; body: string };

/** After this long a first load is probably the API waking from sleep. */
const WAKING_AFTER_MS = 4000;

function ActionLink({ action, primary }: { action: Action; primary: boolean }) {
  const className = primary
    ? "inline-flex h-[54px] items-center justify-center gap-2.5 bg-primary px-6 text-[15px] font-bold"
    : "inline-flex h-[54px] items-center justify-center border border-[#F4EEE8]/30 px-5 text-[15px] font-semibold text-[#F4EEE8]";
  return "href" in action ? (
    <Link href={action.href} className={className}>
      {action.label}
    </Link>
  ) : (
    <button type="button" onClick={action.onClick} className={className}>
      {action.label}
    </button>
  );
}

export function Panel({
  tone,
  icon,
  heading,
  body,
  code,
  actions,
  role,
}: {
  tone: "neutral" | "error" | "brand" | "warn";
  icon: ReactNode;
  heading: string;
  body: string;
  code?: string;
  actions: Action[];
  role: "status" | "alert";
}) {
  const tones = {
    neutral: "border-[#F4EEE8]/15 bg-transparent",
    error: "border-[#FF6B5E]/40 bg-[#FF6B5E]/[0.05]",
    brand: "border-[#F2601E]/45 bg-[#F2601E]/[0.05]",
    warn: "border-[#F2B33D]/40 bg-[#F2B33D]/[0.05]",
  } as const;
  return (
    <div
      role={role}
      className={`booking-motion flex animate-[booking-rise_.6s_cubic-bezier(.2,.7,.2,1)_both] flex-col items-stretch gap-4 border px-5 py-8 sm:items-start sm:px-12 sm:py-16 ${tones[tone]}`}
    >
      {icon}
      <h2 className="font-cinema-display text-[clamp(34px,4.4vw,60px)] font-extrabold uppercase leading-[0.92] text-[#F4EEE8]">
        {heading}
      </h2>
      <p className="max-w-[520px] text-[clamp(15px,1.25vw,17px)] leading-relaxed text-[#C9C0B7]">{body}</p>
      {code ? <span className="font-mono text-xs text-[#8F867E]">{code}</span> : null}
      {actions.length > 0 ? (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          {actions.map((action, index) => (
            <ActionLink key={action.label} action={action} primary={index === 0} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function IconBox({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="flex size-16 items-center justify-center border-2" style={{ borderColor: color, color }}>
      {children}
    </span>
  );
}

function Skeleton() {
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-6">
      <div className="booking-shimmer aspect-video min-w-0 flex-[2_1_420px]" />
      <div className="flex flex-[1_1_260px] flex-col gap-3">
        {[
          ["40px", "80%"],
          ["18px", "60%"],
          ["14px", "90%"],
          ["14px", "85%"],
          ["56px", "50%"],
        ].map(([height, width], index) => (
          <div key={index} className="booking-shimmer" style={{ height, width }} />
        ))}
      </div>
    </div>
  );
}

export function Waking() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (seconds * 1000 < WAKING_AFTER_MS) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center gap-x-6 gap-y-4 border border-[#F2B33D]/45 bg-[#F2B33D]/[0.06] p-5 sm:p-7"
    >
      <span aria-hidden="true" className="size-11 shrink-0 animate-spin rounded-full border-[3px] border-[#F4EEE8]/15 border-t-[#F2B33D]" />
      <div className="flex flex-[1_1_260px] flex-col gap-1.5">
        <span className="font-cinema-display text-[clamp(24px,2.4vw,32px)] font-extrabold uppercase leading-none">
          Waking up Maqady
        </span>
        <span className="text-[15px] leading-normal text-[#E9D7B0]">
          The first request after a quiet spell takes a little longer, usually under 30 seconds. Your page will load by
          itself.
        </span>
      </div>
      <span className="font-mono text-[13px] text-[#F5C76B]">{seconds}s</span>
    </div>
  );
}

/**
 * The page-level states of the booking steps (MaqadyState): loading skeleton (with "waking"
 * after a few seconds), empty, error, session expired and pending.
 */
export function BookingState(props: StateProps) {
  let content: ReactNode;

  if (props.kind === "loading") {
    content = (
      <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-5">
        <Waking />
        <Skeleton />
      </div>
    );
  } else if (props.kind === "empty") {
    content = (
      <Panel
        role="status"
        tone="neutral"
        icon={
          <IconBox color="#A79E95">
            <List aria-hidden="true" className="size-7" />
          </IconBox>
        }
        heading={props.heading}
        body={props.body}
        actions={props.action ? [props.action] : []}
      />
    );
  } else if (props.kind === "error") {
    const status = props.error instanceof ApiError && props.error.status > 0 ? props.error.status : null;
    content = (
      <Panel
        role="alert"
        tone="error"
        icon={
          <IconBox color="#FF6B5E">
            <TriangleAlert aria-hidden="true" className="size-7" />
          </IconBox>
        }
        heading="Something went wrong"
        body="We couldn’t load this page. Your bookings and payments are safe. Check your connection and try again."
        code={status ? `Error ${status}` : undefined}
        actions={[{ label: "Try again", onClick: props.onRetry }]}
      />
    );
  } else if (props.kind === "session") {
    content = (
      <Panel
        role="status"
        tone="brand"
        icon={
          <IconBox color="#F2601E">
            <ShieldCheck aria-hidden="true" className="size-7" />
          </IconBox>
        }
        heading="Your session expired"
        body="For your security you were signed out after a while without activity. Sign in again and we’ll bring you back here."
        actions={[
          { label: "Sign in again", href: `/login?returnTo=${encodeURIComponent(props.returnTo)}` },
          { label: "Back to home", href: "/" },
        ]}
      />
    );
  } else {
    content = (
      <div
        role="status"
        aria-live="polite"
        className="booking-motion flex animate-[booking-rise_.6s_cubic-bezier(.2,.7,.2,1)_both] flex-col items-stretch gap-4 border border-[#F2B33D]/40 bg-[#F2B33D]/[0.05] px-5 py-8 sm:items-start sm:px-12 sm:py-16"
      >
        <span aria-hidden="true" className="size-14 animate-spin rounded-full border-[3px] border-[#F4EEE8]/15 border-t-[#F2601E]" />
        <h2 className="font-cinema-display text-[clamp(34px,4.4vw,60px)] font-extrabold uppercase leading-[0.92]">
          {props.heading}
        </h2>
        <p className="max-w-[520px] text-[clamp(15px,1.25vw,17px)] leading-relaxed text-[#C9C0B7]">{props.body}</p>
      </div>
    );
  }

  return (
    <main className={`${BOOKING_PAGE} flex flex-1 flex-col gap-[clamp(20px,2.5vw,32px)] pb-20 pt-24 text-[#F4EEE8] sm:pt-28`}>
      <div className="flex flex-col gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A79E95]">Maqady</span>
        <h1 className="font-cinema-display text-[clamp(48px,7vw,104px)] font-extrabold uppercase leading-[0.84]">
          {props.title}
        </h1>
      </div>
      {content}
    </main>
  );
}

/** True when an API answer means the sign-in is gone. */
export function isSessionError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export function errorCode(error: unknown): string | null {
  return error instanceof ApiError ? error.code : null;
}

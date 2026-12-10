"use client";

import { useEffect, useState } from "react";
import { Clock } from "@/components/ui/icons";

/** This browser's clock, re-read every `intervalMs`; pass the server offset to get server time. */
export function useServerNow(clockOffsetMs: number, intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now + clockOffsetMs;
}

/** Whole seconds left on a hold, judged by the server's clock against its stored expiry. */
export function secondsLeft(expiresAt: string, serverNow: number): number {
  const expires = Date.parse(expiresAt);
  if (!Number.isFinite(expires)) return 0;
  return Math.max(0, Math.ceil((expires - serverNow) / 1000));
}

function clockLabel(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/**
 * The hold countdown (MaqadyHold): a pill beside the summary, or a block on the expired page.
 * It turns red in the last minute. `seconds` comes from `secondsLeft`, never a local start time.
 */
export function HoldTimer({
  seconds: rawSeconds,
  totalSeconds,
  variant = "pill",
}: {
  seconds: number;
  totalSeconds: number;
  variant?: "pill" | "block";
}) {
  // A browser clock a second ahead of the server's offset sample must not read "5:01" on a 5:00 hold.
  const seconds = Math.min(rawSeconds, totalSeconds);
  const gone = seconds <= 0;
  const warn = seconds < 60;
  const label = clockLabel(seconds);
  const tone = gone || warn ? "border-[#FF6B5E]/50 bg-[#FF6B5E]/[0.08] text-[#FF6B5E]" : "border-[#F4EEE8]/15 text-[#F4EEE8]";
  // Screen readers hear the time once a minute and in the last ten seconds, not every second.
  const spoken = seconds % 60 === 0 || seconds <= 10;

  if (variant === "block") {
    return (
      <div
        role="timer"
        aria-label={gone ? "Hold expired" : `Seats held for ${label}`}
        className={`flex flex-col gap-3 border px-5 py-5 transition-colors duration-500 ${tone}`}
      >
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#A79E95]">
            {gone ? "Hold expired" : "Seats held for"}
          </span>
          <span className="font-cinema-display text-[52px] font-extrabold leading-none tabular-nums">{label}</span>
        </div>
        <div aria-hidden="true" className="h-1 overflow-hidden bg-[#F4EEE8]/12">
          <div
            className={`h-full transition-[width] duration-1000 ease-linear ${gone || warn ? "bg-[#FF6B5E]" : "bg-[#F2601E]"}`}
            style={{ width: `${Math.max(0, Math.min(100, (seconds / totalSeconds) * 100)).toFixed(2)}%` }}
          />
        </div>
        <span className="text-[13px] leading-normal text-[#A79E95]">
          {gone
            ? "Your seats were released. Pick seats again to continue."
            : warn
              ? "Less than a minute left. Finish soon or the seats are released."
              : "Seats are released if the timer runs out."}
        </span>
      </div>
    );
  }

  return (
    <span
      role="timer"
      aria-live={spoken ? "polite" : "off"}
      aria-label={gone ? "Hold expired" : `Seats held for ${label}`}
      className={`inline-flex h-[38px] shrink-0 items-center gap-2 whitespace-nowrap border px-3.5 font-mono text-[15px] font-semibold transition-colors duration-500 ${tone}`}
    >
      <Clock aria-hidden="true" className="size-4" />
      {label}
      <span className="font-sans text-[13px] font-medium text-[#A79E95]">{gone ? "expired" : "left"}</span>
    </span>
  );
}

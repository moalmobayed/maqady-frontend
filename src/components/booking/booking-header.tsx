"use client";

import Link from "next/link";
import { ArrowLeft, Check } from "@/components/ui/icons";
import { hallLabel, showtimeRange } from "@/lib/booking/format";
import type { BookingShowtime } from "@/lib/booking/types";

const STEPS = ["01 Showtime", "02 Seats", "03 Checkout", "04 Ticket"] as const;

/** Index of the current step: 1 seats, 2 sign-in and checkout, 3 ticket (Showtime is always done). */
export type BookingStep = 1 | 2 | 3;

type BackAction = { label: string; href: string } | { label: string; onClick: () => void; busy?: boolean };

/** The page width and gutters every booking step shares. */
export const BOOKING_PAGE = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-14";

export function BookingSteps({ step }: { step: BookingStep }) {
  return (
    <>
      <ol
        aria-label="Booking steps"
        className="hidden gap-3 text-xs font-semibold uppercase tracking-[0.12em] md:flex"
      >
        {STEPS.map((label, index) => {
          const done = index < step;
          const current = index === step;
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className={`flex w-[clamp(84px,7.6vw,110px)] flex-col gap-2.5 ${
                current ? "text-[#F4EEE8]" : done ? "text-[#D9D1C9]" : "text-[#8F867E]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-[3px] ${current ? "bg-[#F2601E]" : done ? "bg-[#D9D1C9]" : "bg-[#F4EEE8]/15"}`}
              />
              <span className="flex flex-wrap items-center gap-1">
                {label}
                {done ? (
                  <>
                    <Check aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">, done</span>
                  </>
                ) : null}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex w-full items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#A79E95] md:hidden">
        <span>
          Step {step + 1} of 4
          <span className="sr-only">: {STEPS[step].slice(3)}</span>
        </span>
        <span aria-hidden="true" className="h-[3px] flex-1 bg-[#F4EEE8]/15">
          <span
            className="block h-full bg-[#F2601E] transition-[width] duration-500"
            style={{ width: `${(step + 1) * 25}%` }}
          />
        </span>
      </div>
    </>
  );
}

/**
 * The top of every booking step: back button, title, the showtime chips (movie, cinema · hall,
 * date · time range, age rating) and the step indicator.
 */
export function BookingHeader({
  title,
  back,
  step,
  showtime,
}: {
  title: string;
  back: BackAction;
  step: BookingStep;
  showtime: BookingShowtime | null;
}) {
  const backClass =
    "flex size-12 shrink-0 items-center justify-center border border-[#F4EEE8]/25 bg-transparent text-[#F4EEE8] transition hover:border-[#F4EEE8]/60";
  return (
    <div className={`${BOOKING_PAGE} flex flex-wrap items-end justify-between gap-x-10 gap-y-5 pt-24 sm:pt-28`}>
      <div className="flex min-w-0 items-end gap-3 sm:gap-6">
        {"href" in back ? (
          <Link href={back.href} aria-label={back.label} className={backClass}>
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
        ) : (
          <button
            type="button"
            aria-label={back.label}
            aria-busy={back.busy || undefined}
            disabled={back.busy}
            onClick={back.onClick}
            className={backClass}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </button>
        )}
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="font-cinema-display text-[clamp(38px,4.4vw,64px)] font-extrabold uppercase leading-[0.88] text-[#F4EEE8]">
            {title}
          </h1>
          {showtime ? (
            <ul aria-label="Showtime" className="flex flex-wrap gap-1.5 text-[13px] font-medium text-[#D9D1C9]">
              <li className="bg-[#1F1B18] px-2.5 py-1.5">{showtime.movie.title}</li>
              <li className="bg-[#1F1B18] px-2.5 py-1.5">{hallLabel(showtime)}</li>
              <li className="bg-[#1F1B18] px-2.5 py-1.5">{showtimeRange(showtime)}</li>
              <li className="bg-[#1F1B18] px-2.5 py-1.5">
                <span className="sr-only">Age rating </span>
                {showtime.movie.ageRating}
              </li>
            </ul>
          ) : null}
        </div>
      </div>
      <BookingSteps step={step} />
    </div>
  );
}

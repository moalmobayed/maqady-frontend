"use client";

import { useQuery } from "@tanstack/react-query";
import { Accessibility } from "@/components/ui/icons";
import { Fragment } from "react";
import { bookingsApi } from "@/lib/admin/bookings/api";
import type { ShowtimeSeatPage, Zone } from "@/lib/admin/bookings/types";
import { ErrorBlock, LoadingBlock } from "../theaters/theater-ui";

export type SeatPrices = Record<Zone, number>;

/** A showtime's layout and its taken seats, read together and refreshed while the picker is open. */
export function useShowtimeSeats(showtimeId: number | null) {
  const layout = useQuery({
    queryKey: ["admin", "seat-page", showtimeId],
    queryFn: () => bookingsApi.seatPage(showtimeId as number),
    enabled: showtimeId !== null,
  });
  const taken = useQuery({
    queryKey: ["admin", "seat-snapshot", showtimeId],
    queryFn: () => bookingsApi.seats(showtimeId as number),
    enabled: showtimeId !== null,
    refetchInterval: 15_000,
  });
  return { layout, taken };
}

/** The price of each picked seat, in piastres, by its row's zone. */
export function seatTotal(page: ShowtimeSeatPage | undefined, seats: string[]): number {
  if (!page) return 0;
  const zoneOf = new Map(page.layout.rows.map((row) => [row.label, row.zone]));
  return seats.reduce((sum, label) => {
    const zone = zoneOf.get(label.replace(/\d+$/, ""));
    return sum + (zone ? page.prices[zone].amount : 0);
  }, 0);
}

/**
 * The hall seen from the screen. Free seats toggle; taken ones are locked. `current` are the
 * booking's own seats, drawn with an outline and pickable although the snapshot lists them as sold.
 */
export function SeatPicker({
  showtimeId,
  selected,
  current = [],
  onChange,
}: {
  showtimeId: number;
  selected: string[];
  current?: string[];
  onChange: (seats: string[]) => void;
}) {
  const { layout, taken } = useShowtimeSeats(showtimeId);

  if (layout.isPending || taken.isPending) return <LoadingBlock rows={5} />;
  if (layout.isError) return <ErrorBlock message={layout.error.message} onRetry={() => void layout.refetch()} />;
  if (taken.isError) return <ErrorBlock message={taken.error.message} onRetry={() => void taken.refetch()} />;

  const page = layout.data;
  const takenSet = new Set(taken.data.seats.map((seat) => seat.label).filter((label) => !current.includes(label)));
  const marks = new Map(page.layout.seatMarks.map((mark) => [`${mark.rowLabel}${mark.seatNumber}`, mark.kind]));
  const aisles = new Set(page.layout.aisleAfter);
  const numbers = Array.from({ length: page.layout.seatsPerRow }, (_, index) => index + 1);
  const limit = page.maxSeatsPerHold;

  const toggle = (label: string) => {
    if (selected.includes(label)) onChange(selected.filter((seat) => seat !== label));
    else if (selected.length < limit) onChange([...selected, label]);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto border border-white/[0.07] bg-[#120f0d] p-4">
        <div className="mx-auto flex w-max flex-col items-center gap-1.5">
          <span className="mb-3 h-1.5 w-full max-w-[420px] rounded-full bg-gradient-to-r from-transparent via-stone-400/60 to-transparent" />
          <span className="-mt-2 mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-stone-500">Screen</span>
          {page.layout.rows.map((row) => (
            <div key={row.label} className="flex items-center gap-1">
              <span className="w-6 text-center font-mono text-[11px] text-stone-500">{row.label}</span>
              {numbers.map((number) => {
                const label = `${row.label}${number}`;
                const mark = marks.get(label);
                const gap = aisles.has(number) ? <span className="w-3" /> : null;
                if (mark === "no_seat") {
                  return (
                    <Fragment key={label}>
                      <span className="size-7" />
                      {gap}
                    </Fragment>
                  );
                }
                const mine = selected.includes(label);
                const was = current.includes(label);
                const isTaken = takenSet.has(label);
                return (
                  <Fragment key={label}>
                    <button
                      type="button"
                      disabled={isTaken || (!mine && selected.length >= limit)}
                      onClick={() => toggle(label)}
                      aria-label={`${label} ${isTaken ? "taken" : mine ? "selected" : was ? "current seat" : "free"}`}
                      aria-pressed={mine}
                      title={label}
                      className={`flex size-7 items-center justify-center border text-[9px] font-bold transition-colors ${
                        mine
                          ? "border-orange-500 bg-orange-600 text-[#0d0b0a]"
                          : isTaken
                            ? "cursor-not-allowed border-transparent bg-[#191513] text-stone-700"
                            : was
                              ? "border-amber-400 bg-[#221d1a] text-amber-200 hover:bg-[#2b2420]"
                              : "border-[#3d3530] bg-[#221d1a] text-stone-500 hover:border-stone-400"
                      } disabled:hover:border-[#3d3530]`}
                    >
                      {mine ? label : mark === "wheelchair" ? <Accessibility aria-hidden="true" className="size-3.5" /> : ""}
                    </button>
                    {gap}
                  </Fragment>
                );
              })}
              <span className="w-6 text-center font-mono text-[11px] text-stone-500">{row.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-stone-400">
        <Legend className="border-orange-500 bg-orange-600">Selected</Legend>
        {current.length > 0 && <Legend className="border-amber-400 bg-[#221d1a]">Current seats</Legend>}
        <Legend className="border-[#3d3530] bg-[#221d1a]">Free</Legend>
        <Legend className="border-transparent bg-[#191513]">Taken</Legend>
        <span className="ml-auto">
          {(["front", "middle", "back"] as const)
            .map((zone) => `${zone[0].toUpperCase()}${zone.slice(1)} EGP ${page.prices[zone].amount / 100}`)
            .join(" · ")}
        </span>
      </div>
    </div>
  );
}

function Legend({ className, children }: { className: string; children: string }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-3.5 border ${className}`} />
      {children}
    </span>
  );
}

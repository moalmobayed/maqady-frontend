"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Accessibility, ChevronLeft, ChevronRight, X } from "@/components/ui/icons";
import { formatMoney, ZONE_NAMES, ZONE_ORDER } from "@/lib/booking/format";
import type { Money, SeatPage, SeatZone } from "@/lib/booking/types";

export type SeatState = "available" | "selected" | "booked" | "held";

export type MapSeat = {
  label: string;
  row: string;
  number: number;
  zone: SeatZone;
  price: Money;
  wheelchair: boolean;
  state: SeatState;
};

type Cell = { kind: "gap"; number: number } | { kind: "seat"; number: number; seat: MapSeat };

export type MapRow = { label: string; zone: SeatZone; cells: Cell[] };

/** The hall as rows of cells (seats and gaps), each seat with its state right now. */
export function buildRows(
  page: SeatPage,
  stateOf: (label: string) => "available" | "booked" | "held",
  selected: ReadonlySet<string>,
): MapRow[] {
  const marks = new Map(page.layout.seatMarks.map((mark) => [`${mark.rowLabel}${mark.seatNumber}`, mark.kind]));
  return page.layout.rows.map((row) => ({
    label: row.label,
    zone: row.zone,
    cells: Array.from({ length: page.layout.seatsPerRow }, (_, index): Cell => {
      const number = index + 1;
      const label = `${row.label}${number}`;
      const mark = marks.get(label);
      if (mark === "no_seat") return { kind: "gap", number };
      const taken = stateOf(label);
      return {
        kind: "seat",
        number,
        seat: {
          label,
          row: row.label,
          number,
          zone: row.zone,
          price: page.prices[row.zone],
          wheelchair: mark === "wheelchair",
          state: taken !== "available" ? taken : selected.has(label) ? "selected" : "available",
        },
      };
    }),
  }));
}

const STATE_WORDS: Record<SeatState, string> = {
  available: "available",
  selected: "selected",
  booked: "booked",
  held: "being booked by someone else",
};

function seatAriaLabel(seat: MapSeat): string {
  return `Row ${seat.row} seat ${seat.number}, ${ZONE_NAMES[seat.zone]}, ${formatMoney(seat.price)}${
    seat.wheelchair ? ", wheelchair space" : ""
  }, ${STATE_WORDS[seat.state]}`;
}

/** Each seat's lift and tilt so the rows curve around the screen (flat on phones). */
function curveStyles(page: SeatPage, compact: boolean): CSSProperties[] {
  const [width, gap, aisle, depth] = compact ? [34, 6, 22, 30] : [40, 8, 24, 24];
  const positions: number[] = [];
  let x = 0;
  for (let number = 1; number <= page.layout.seatsPerRow; number += 1) {
    positions.push(x);
    x += width + gap + (page.layout.aisleAfter.includes(number) ? aisle + gap : 0);
  }
  const middle = (positions[0] + positions[positions.length - 1]) / 2;
  const half = Math.max(1, (positions[positions.length - 1] - positions[0]) / 2);
  return positions.map((position) => {
    const u = (position - middle) / half;
    const lift = (-depth * u * u).toFixed(1);
    const tilt = ((Math.atan((-2 * depth * u) / half) * 180) / Math.PI).toFixed(2);
    return {
      transform: `translateY(calc(var(--curve) * ${lift}px)) rotate(calc(var(--curve) * ${tilt}deg))`,
    };
  });
}

const SEAT_BASE =
  "relative flex shrink-0 items-center justify-center border p-0 font-mono leading-none focus-visible:z-10";

function seatClass(seat: MapSeat, compact: boolean): string {
  const size = compact ? "h-10 w-10 text-[11px] md:h-[30px] md:w-[34px] md:text-[9px]" : "h-10 w-10 text-[11px] md:h-9";
  if (seat.state === "selected") {
    return `${SEAT_BASE} ${size} booking-motion animate-[booking-pop_.35s_cubic-bezier(.3,1.6,.5,1)_both] border-[#F2601E] bg-[#F2601E] font-bold text-[#0D0B0A] shadow-[0_0_0_4px_rgba(242,96,30,0.25)]`;
  }
  if (seat.state === "booked") {
    return `${SEAT_BASE} ${size} cursor-not-allowed border-[#191513] bg-[#191513] text-[#6E655E]`;
  }
  if (seat.state === "held") {
    return `${SEAT_BASE} ${size} cursor-not-allowed border-[1.5px] border-dashed border-[#5A514A] bg-[repeating-linear-gradient(135deg,rgba(244,238,232,0.12)_0_2px,transparent_2px_6px)]`;
  }
  if (seat.wheelchair) {
    return `${SEAT_BASE} ${size} cursor-pointer border-[#3E6A8F] bg-[#18232D] text-[#8FC3EE] hover:border-[#8FC3EE]`;
  }
  return `${SEAT_BASE} ${size} cursor-pointer border-[#3D3530] bg-[#221D1A] font-medium text-[#BDB3AA] transition-[border-color,background-color,transform] duration-150 hover:-translate-y-[3px] hover:border-[#F2601E] hover:bg-[#2E2521] hover:text-[#F4EEE8]`;
}

function zoneRows(page: SeatPage): { zone: SeatZone; rows: string }[] {
  return ZONE_ORDER.flatMap((zone) => {
    const labels = page.layout.rows.filter((row) => row.zone === zone).map((row) => row.label);
    if (labels.length === 0) return [];
    return [{ zone, rows: labels.length === 1 ? labels[0] : `${labels[0]}–${labels[labels.length - 1]}` }];
  });
}

function Legend() {
  const swatch = "flex h-5 w-[22px] items-center justify-center border";
  return (
    <ul
      aria-label="Seat legend"
      className="mt-[18px] flex flex-wrap justify-center gap-x-5 gap-y-2.5 px-4 text-[13px] text-[#D9D1C9]"
    >
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={`${swatch} border-[#3D3530] bg-[#221D1A]`} />
        Available
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={`${swatch} border-[#F2601E] bg-[#F2601E]`} />
        Selected
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={`${swatch} border-[#191513] bg-[#191513] text-[#6E655E]`}>
          <X className="size-3" />
        </span>
        Booked
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={`${swatch} border-[1.5px] border-dashed border-[#5A514A] bg-[repeating-linear-gradient(135deg,rgba(244,238,232,0.12)_0_2px,transparent_2px_6px)]`}
        />
        Being booked
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={`${swatch} border-[#3E6A8F] bg-[#18232D] text-[#8FC3EE]`}>
          <Accessibility className="size-3" />
        </span>
        Wheelchair space
      </li>
    </ul>
  );
}

/**
 * The live seat map: screen, legend, zone prices and the hall's seats, one real button each.
 * Arrow keys move between free seats (one tab stop for the whole map); Enter or Space picks.
 */
export function SeatMap({
  page,
  rows,
  liveLabel,
  onToggle,
}: {
  page: SeatPage;
  rows: MapRow[];
  liveLabel: string;
  onToggle: (seat: MapSeat) => void;
}) {
  const compact = page.layout.seatsPerRow > 16;
  const curve = curveStyles(page, compact);
  const scroller = useRef<HTMLDivElement>(null);
  const seatButtons = useRef(new Map<string, HTMLButtonElement>());
  const [focusedLabel, setFocusedLabel] = useState<string | null>(null);
  const [visible, setVisible] = useState<[number, number]>([0, 1]);

  const pickable = (seat: MapSeat) => seat.state === "available" || seat.state === "selected";
  const firstPickable = rows.flatMap((row) => row.cells).find((cell) => cell.kind === "seat" && pickable(cell.seat));
  const focusTarget =
    focusedLabel && rows.some((row) => row.cells.some((cell) => cell.kind === "seat" && cell.seat.label === focusedLabel && pickable(cell.seat)))
      ? focusedLabel
      : firstPickable?.kind === "seat"
        ? firstPickable.seat.label
        : null;

  // Start a wide hall scrolled to its middle, as the design does on phones.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
  }, []);

  function measure() {
    const element = scroller.current;
    if (!element) return;
    const width = element.scrollWidth || 1;
    setVisible([element.scrollLeft / width, (element.scrollLeft + element.clientWidth) / width]);
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, rowIndex: number, number: number) {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    const find = (r: number, n: number) => {
      const cell = rows[r]?.cells[n - 1];
      return cell?.kind === "seat" && pickable(cell.seat) ? cell.seat : null;
    };
    let target: MapSeat | null = null;
    if (event.key === "Home" || event.key === "End") {
      const cells = rows[rowIndex].cells;
      const ordered = event.key === "Home" ? cells : [...cells].reverse();
      const cell = ordered.find((item) => item.kind === "seat" && pickable(item.seat));
      target = cell?.kind === "seat" ? cell.seat : null;
    } else if (steps[event.key]) {
      const [dr, dn] = steps[event.key];
      let r = rowIndex;
      let n = number;
      while (!target) {
        r += dr;
        n += dn;
        if (r < 0 || r >= rows.length || n < 1 || n > page.layout.seatsPerRow) break;
        target = find(r, n);
      }
    } else {
      return;
    }
    event.preventDefault();
    if (target) {
      setFocusedLabel(target.label);
      seatButtons.current.get(target.label)?.focus();
    }
  }

  const bands = zoneRows(page);
  const showStrip = visible[1] - visible[0] < 0.999;

  return (
    <section
      aria-label="Seat map"
      className="flex flex-col items-center border-y border-[#F4EEE8]/[0.06] bg-[radial-gradient(ellipse_60%_38%_at_50%_0%,rgba(244,238,232,0.08),transparent_70%),#110E0C] pb-[clamp(24px,3.3vw,48px)] pt-[clamp(28px,3.3vw,48px)] md:border-x"
    >
      <div
        aria-hidden="true"
        className="booking-motion h-[clamp(26px,3.2vw,46px)] w-[min(820px,86%)] animate-[booking-glow_4s_ease-in-out_infinite] rounded-b-[50%_100%] border-b-[3px] border-[#F4EEE8]/90 drop-shadow-[0_10px_18px_rgba(244,238,232,0.35)]"
      />
      <span className="mt-3 text-xs font-semibold uppercase tracking-[0.4em] text-[#A79E95]">Screen</span>
      <Legend />
      <ul aria-label="Prices by zone" className="mt-3.5 flex flex-wrap justify-center gap-2 px-4">
        {bands.map((band) => (
          <li key={band.zone} className="flex h-[30px] items-center gap-2 whitespace-nowrap bg-[#1F1B18] px-3 text-[13px]">
            <span className="font-cinema-display text-[15px] font-bold uppercase tracking-[0.05em]">
              {ZONE_NAMES[band.zone]}
            </span>
            <span className="text-[#A79E95]">Rows {band.rows}</span>
            <span className="font-bold">{formatMoney(page.prices[band.zone])}</span>
          </li>
        ))}
      </ul>
      <span aria-live="polite" className="mt-3 flex items-center gap-2 text-xs text-[#A79E95]">
        <span aria-hidden="true" className="size-[7px] animate-pulse rounded-full bg-[#3FBF7F]" />
        {liveLabel}
      </span>

      <div
        ref={scroller}
        onScroll={measure}
        className="mt-3 w-full overflow-x-auto overscroll-x-contain pb-2 pt-[30px] [--curve:0] md:[--curve:1]"
      >
        <div role="group" aria-label="Seats" className="mx-auto flex w-max flex-col gap-1.5 px-4 md:gap-[9px]">
          {rows.map((row, rowIndex) => {
            const zoneStart = rowIndex === 0 || rows[rowIndex - 1].zone !== row.zone;
            return (
              <div key={row.label} className="contents">
                {zoneStart ? (
                  <div className="flex justify-start pb-2.5 pt-2 md:justify-center">
                    <span className="sticky left-4 whitespace-nowrap bg-[#1F1B18] px-3 py-1.5 font-cinema-display text-[15px] font-bold uppercase leading-none tracking-[0.06em] text-[#D9D1C9]">
                      {ZONE_NAMES[row.zone]} · {formatMoney(page.prices[row.zone])}
                    </span>
                  </div>
                ) : null}
                <div role="group" aria-label={`Row ${row.label}`} className="flex items-center gap-1 md:gap-2">
                  <span
                    aria-hidden="true"
                    className="sticky left-0 z-[2] w-[26px] shrink-0 bg-[#110E0C] text-center font-mono text-xs font-medium leading-[26px] text-[#8F867E] md:bg-transparent md:[transform:translateY(-22px)]"
                  >
                    {row.label}
                  </span>
                  {row.cells.map((cell) => {
                    const aisle = page.layout.aisleAfter.includes(cell.number);
                    return (
                      <div key={cell.number} className="flex items-center gap-1 md:gap-2">
                        <span className="block shrink-0" style={curve[cell.number - 1]}>
                          {cell.kind === "gap" ? (
                            <span aria-hidden="true" className={`block ${compact ? "h-10 w-10 md:h-[30px] md:w-[34px]" : "h-10 w-10 md:h-9"}`} />
                          ) : (
                            <button
                              ref={(element) => {
                                if (element) seatButtons.current.set(cell.seat.label, element);
                                else seatButtons.current.delete(cell.seat.label);
                              }}
                              type="button"
                              title={`${cell.seat.label} · ${ZONE_NAMES[cell.seat.zone]} · ${formatMoney(cell.seat.price)}`}
                              aria-label={seatAriaLabel(cell.seat)}
                              aria-pressed={cell.seat.state === "selected" ? true : pickable(cell.seat) ? false : undefined}
                              disabled={!pickable(cell.seat)}
                              tabIndex={focusTarget === cell.seat.label ? 0 : -1}
                              onFocus={() => setFocusedLabel(cell.seat.label)}
                              onClick={() => onToggle(cell.seat)}
                              onKeyDown={(event) => moveFocus(event, rowIndex, cell.number)}
                              className={seatClass(cell.seat, compact)}
                            >
                              {cell.seat.state === "booked" ? (
                                <X aria-hidden="true" className="size-3.5" />
                              ) : cell.seat.state === "held" ? null : cell.seat.wheelchair ? (
                                <Accessibility aria-hidden="true" className="size-4" />
                              ) : (
                                cell.number
                              )}
                            </button>
                          )}
                        </span>
                        {aisle ? <span aria-hidden="true" className="w-3 shrink-0 md:w-4" /> : null}
                      </div>
                    );
                  })}
                  <span aria-hidden="true" className="w-[26px] shrink-0 text-center font-mono text-xs font-medium text-[#8F867E] md:[transform:translateY(-22px)]">
                    {row.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showStrip ? (
        <>
          <div className="mt-2.5 flex w-[calc(100%-40px)] items-center gap-2">
            <button
              type="button"
              aria-label="Scroll the seat map left"
              onClick={() => scroller.current?.scrollBy({ left: -200, behavior: "smooth" })}
              className="flex size-11 shrink-0 items-center justify-center border border-[#F4EEE8]/25 bg-transparent text-[#F4EEE8]"
            >
              <ChevronLeft aria-hidden="true" className="size-[18px]" />
            </button>
            <div
              role="presentation"
              onClick={(event) => {
                const element = scroller.current;
                if (!element) return;
                const box = event.currentTarget.getBoundingClientRect();
                element.scrollLeft = ((event.clientX - box.left) / box.width) * element.scrollWidth - element.clientWidth / 2;
              }}
              className="relative h-7 flex-1 cursor-pointer bg-[repeating-linear-gradient(90deg,#2A2420_0_6px,transparent_6px_9px)]"
            >
              <span
                className="absolute -bottom-[3px] -top-[3px] border-2 border-[#F2601E] transition-[left] duration-150"
                style={{ left: `${(visible[0] * 100).toFixed(1)}%`, width: `${Math.max(8, (visible[1] - visible[0]) * 100).toFixed(1)}%` }}
              />
            </div>
            <button
              type="button"
              aria-label="Scroll the seat map right"
              onClick={() => scroller.current?.scrollBy({ left: 200, behavior: "smooth" })}
              className="flex size-11 shrink-0 items-center justify-center border border-[#F4EEE8]/25 bg-transparent text-[#F4EEE8]"
            >
              <ChevronRight aria-hidden="true" className="size-[18px]" />
            </button>
          </div>
          <span className="mt-1.5 px-4 text-center text-xs text-[#8F867E]">
            {page.layout.rowCount} rows × {page.layout.seatsPerRow} seats · drag sideways or tap the strip to move
          </span>
        </>
      ) : null}
    </section>
  );
}

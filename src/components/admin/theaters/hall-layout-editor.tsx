"use client";

import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { Accessibility, Minus, Plus } from "@/components/ui/icons";
import { useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { AdminApiError, hallsApi, theatersApi } from "@/lib/admin/theaters/api";
import type { Hall, HallLayout, SeatMarkKind, Theater, Zone } from "@/lib/admin/theaters/types";
import { theaterKey } from "./theater-detail";
import { hallsKey } from "./theater-overview-tab";
import { ErrorBlock, LoadingBlock, PageTitle, egp, primaryButton } from "./theater-ui";
import { THEATERS_KEY } from "./theaters-list";

const ROW_LABELS = "ABCDEFGHJKLMNOP";
const ROWS = { min: 4, max: 15 };
const SEATS = { min: 8, max: 20 };
const AISLE_OFFSET = 4;
const ZONE_COLORS: Record<Zone, string> = { front: "#5B7083", middle: "#B8501F", back: "#7A6A55" };
const ZONE_LABELS: Record<Zone, string> = { front: "Front", middle: "Middle", back: "Back" };

type Tool = Zone | SeatMarkKind;
type Draft = { rowCount: number; seatsPerRow: number; zones: Zone[]; marks: Record<string, SeatMarkKind> };

const markKey = (row: string, seat: number) => `${row}-${seat}`;

function draftOf(layout: HallLayout): Draft {
  return {
    rowCount: layout.rowCount,
    seatsPerRow: layout.seatsPerRow,
    zones: layout.rows.map((row) => row.zone),
    marks: Object.fromEntries(layout.seatMarks.map((mark) => [markKey(mark.rowLabel, mark.seatNumber), mark.kind])),
  };
}

/** Aisles follow seat 4 and the 4th seat from the end, as the API lays them out. */
function aislesOf(seatsPerRow: number): Set<number> {
  return new Set([AISLE_OFFSET, seatsPerRow - AISLE_OFFSET]);
}

export const hallKey = (hallId: number) => ["admin", "hall", hallId] as const;
export const layoutKey = (hallId: number) => ["admin", "hall-layout", hallId] as const;

export function HallLayoutEditor({ theaterId, hallId }: { theaterId: number; hallId: number }) {
  const [theater, hall, layout] = useQueries({
    queries: [
      { queryKey: theaterKey(theaterId), queryFn: () => theatersApi.get(theaterId) },
      { queryKey: hallKey(hallId), queryFn: () => hallsApi.get(hallId) },
      { queryKey: layoutKey(hallId), queryFn: () => hallsApi.layout(hallId) },
    ],
  });

  if (theater.isPending || hall.isPending || layout.isPending) return <LoadingBlock rows={10} />;
  const failed = theater.error ?? hall.error ?? layout.error;
  if (failed || !theater.data || !hall.data || !layout.data) {
    return <ErrorBlock message={failed?.message ?? "This hall couldn't be loaded."} />;
  }
  if (hall.data.theaterId !== theaterId) return <ErrorBlock message="This hall belongs to another theater." />;
  return <Editor key={layout.data.updatedAt} theater={theater.data} hall={hall.data} layout={layout.data} />;
}

function Editor({ theater, hall, layout }: { theater: Theater; hall: Hall; layout: HallLayout }) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [draft, setDraft] = useState(() => draftOf(layout));
  const [tool, setTool] = useState<Tool>("middle");
  const rowLabels = ROW_LABELS.slice(0, draft.rowCount).split("");
  const aisles = aislesOf(draft.seatsPerRow);
  const retired = hall.status === "retired";

  const counts = { front: 0, middle: 0, back: 0, wheelchair: 0, no_seat: 0 };
  rowLabels.forEach((row, index) => {
    for (let seat = 1; seat <= draft.seatsPerRow; seat += 1) {
      const mark = draft.marks[markKey(row, seat)];
      if (mark === "no_seat") counts.no_seat += 1;
      else {
        counts[draft.zones[index]] += 1;
        if (mark === "wheelchair") counts.wheelchair += 1;
      }
    }
  });
  const total = counts.front + counts.middle + counts.back;

  const resize = (rowCount: number, seatsPerRow: number) => {
    const zones = Array.from({ length: rowCount }, (_, index) => draft.zones[index] ?? draft.zones.at(-1) ?? "back");
    const labels = new Set(ROW_LABELS.slice(0, rowCount).split(""));
    const marks = Object.fromEntries(
      Object.entries(draft.marks).filter(([key]) => {
        const [row, seat] = key.split("-");
        return labels.has(row) && Number(seat) <= seatsPerRow;
      }),
    );
    setDraft({ rowCount, seatsPerRow, zones, marks });
  };

  const paintRow = (index: number) => {
    if (tool !== "front" && tool !== "middle" && tool !== "back") return;
    setDraft({ ...draft, zones: draft.zones.map((zone, at) => (at === index ? (tool as Zone) : zone)) });
  };
  const paintSeat = (index: number, row: string, seat: number) => {
    if (tool === "front" || tool === "middle" || tool === "back") return paintRow(index);
    const key = markKey(row, seat);
    const marks = { ...draft.marks };
    if (marks[key] === tool) delete marks[key];
    else marks[key] = tool;
    setDraft({ ...draft, marks });
  };

  const save = useMutation({
    mutationFn: () =>
      hallsApi.replaceLayout(hall.id, {
        rowCount: draft.rowCount,
        seatsPerRow: draft.seatsPerRow,
        rowZones: draft.zones,
        seatMarks: Object.entries(draft.marks).map(([key, kind]) => {
          const [rowLabel, seat] = key.split("-");
          return { rowLabel, seatNumber: Number(seat), kind };
        }),
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(layoutKey(hall.id), saved);
      void queryClient.invalidateQueries({ queryKey: hallKey(hall.id) });
      void queryClient.invalidateQueries({ queryKey: hallsKey(theater.id) });
      void queryClient.invalidateQueries({ queryKey: THEATERS_KEY });
      showToast({
        title: "Layout saved",
        message: `${hall.name} layout saved · ${saved.seatCount} seats.`,
        variant: "success",
      });
    },
    onError: (error) =>
      showToast({
        title: "Layout not saved",
        message:
          error instanceof AdminApiError && error.code === "HALL_IN_USE"
            ? "Seats are being booked for an upcoming showtime in this hall. Try again once it ends, or change it after the showtimes."
            : error.message,
        variant: "error",
      }),
  });

  const prices = theater.defaultPrices;
  const tools: { key: Tool; label: string; swatch: string; border?: string }[] = [
    ...(["front", "middle", "back"] as const).map((zone) => ({
      key: zone,
      label: `${ZONE_LABELS[zone]}${prices ? ` · ${egp(prices[zone])}` : ""}`,
      swatch: ZONE_COLORS[zone],
    })),
    { key: "wheelchair", label: "Wheelchair space", swatch: "#18232D", border: "1px solid #3E6A8F" },
    { key: "no_seat", label: "No seat", swatch: "transparent", border: "1px dashed #6E655E" },
  ];
  const steppers = [
    { label: "Rows", value: draft.rowCount, range: ROWS, set: (value: number) => resize(value, draft.seatsPerRow) },
    { label: "Seats per row", value: draft.seatsPerRow, range: SEATS, set: (value: number) => resize(draft.rowCount, value) },
  ];

  return (
    <div className="flex flex-col gap-[22px] pb-16">
      <PageTitle
        back={{ href: `/admin/theaters/${theater.id}?tab=halls`, label: `${theater.name} · Halls` }}
        title={`${hall.name} layout`}
        aside={
          <span className="font-mono text-sm text-stone-300">
            {total} seats · {counts.front} front · {counts.middle} middle · {counts.back} back · {counts.wheelchair}{" "}
            wheelchair
          </span>
        }
      />

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border border-white/[0.07] bg-[#151311] px-4 py-3.5">
        {steppers.map(({ label, value, range, set }) => (
          <span key={label} className="flex items-center gap-2.5 text-sm">
            {label}
            <span className="flex border border-white/[0.22]">
              <button
                type="button"
                aria-label={`Decrease ${label}`}
                disabled={retired || value <= range.min}
                onClick={() => set(value - 1)}
                className="flex size-[38px] items-center justify-center disabled:opacity-40"
              >
                <Minus aria-hidden="true" className="size-[15px]" />
              </button>
              <span className="flex w-11 items-center justify-center font-mono text-[15px] font-bold">{value}</span>
              <button
                type="button"
                aria-label={`Increase ${label}`}
                disabled={retired || value >= range.max}
                onClick={() => set(value + 1)}
                className="flex size-[38px] items-center justify-center disabled:opacity-40"
              >
                <Plus aria-hidden="true" className="size-[15px]" />
              </button>
            </span>
          </span>
        ))}
        <span aria-hidden="true" className="h-7 w-px bg-white/[0.12]" />
        <span className="text-sm font-semibold">Paint</span>
        {tools.map(({ key, label, swatch, border }) => (
          <button
            key={key}
            type="button"
            aria-pressed={tool === key}
            onClick={() => setTool(key)}
            className={`flex h-[38px] items-center gap-2 whitespace-nowrap border px-3 text-[13px] font-semibold ${
              tool === key ? "border-stone-100 bg-white/10 text-stone-100" : "border-white/20 text-stone-300"
            }`}
          >
            <span className="size-3.5" style={{ background: swatch, border: border ?? "none" }} />
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border border-white/[0.07] bg-[#151311] px-4 py-7">
        <div className="mx-auto flex w-max flex-col items-center gap-1.5">
          <div className="h-1 w-[70%] bg-stone-100" />
          <span className="mb-3 text-[11px] font-semibold tracking-[0.4em] text-stone-400">SCREEN</span>
          {rowLabels.map((row, index) => (
            <div key={row} className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Paint row ${row}`}
                title="Paint whole row"
                onClick={() => paintRow(index)}
                className="mr-2 h-[26px] w-[34px] border border-white/25 font-mono text-xs font-semibold text-stone-100 hover:border-orange-500"
              >
                {row}
              </button>
              {Array.from({ length: draft.seatsPerRow }, (_, at) => {
                const seat = at + 1;
                const mark = draft.marks[markKey(row, seat)];
                const zone = draft.zones[index];
                return (
                  <span key={seat} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => paintSeat(index, row, seat)}
                      aria-label={`Row ${row} seat ${seat}: ${
                        mark === "no_seat" ? "no seat" : mark === "wheelchair" ? "wheelchair space" : ZONE_LABELS[zone]
                      }`}
                      className="flex h-6 w-[26px] items-center justify-center rounded-[6px_6px_3px_3px] text-[#8FC3EE] transition-colors"
                      style={
                        mark === "no_seat"
                          ? { background: "transparent", border: "1px dashed #4A423C" }
                          : mark === "wheelchair"
                            ? { background: "#18232D", border: "1px solid #3E6A8F" }
                            : { background: ZONE_COLORS[zone] }
                      }
                    >
                      {mark === "wheelchair" && <Accessibility aria-hidden="true" className="size-[13px]" />}
                    </button>
                    {aisles.has(seat) && seat < draft.seatsPerRow && <span className="w-3.5" />}
                  </span>
                );
              })}
              <span className="ml-2.5 w-[70px] text-xs text-stone-400">{ZONE_LABELS[draft.zones[index]]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex flex-wrap gap-[18px] text-sm text-stone-300">
          {(
            [
              ["Front", counts.front, ZONE_COLORS.front],
              ["Middle", counts.middle, ZONE_COLORS.middle],
              ["Back", counts.back, ZONE_COLORS.back],
              ["Wheelchair", counts.wheelchair, "#3E6A8F"],
              ["No seat", counts.no_seat, "#4A423C"],
            ] as const
          ).map(([name, value, color]) => (
            <span key={name} className="flex items-center gap-2">
              <span className="size-3" style={{ background: color }} />
              {name}: {value}
            </span>
          ))}
        </div>
        <button
          type="button"
          disabled={retired || total === 0 || save.isPending}
          onClick={() => save.mutate()}
          className={primaryButton}
        >
          {save.isPending ? "Saving…" : "Save layout"}
        </button>
      </div>
    </div>
  );
}

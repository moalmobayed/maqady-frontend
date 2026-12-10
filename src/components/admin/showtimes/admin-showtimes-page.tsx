"use client";

import { CalendarDays, Clock3, List, Rows3 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  demoHalls,
  demoShowtimeWeek,
  demoTheaters,
  formatDemoDate,
  getDemoShowtimes,
  minutesAfterMidnight,
  showtimeCount,
  type AdminShowtime,
} from "@/lib/admin/showtimes/demo-data";
import { AdminShowtimeDetailDrawer } from "./admin-showtime-detail-drawer";

const timelineStart = 12 * 60;
const timelineMinutes = 14 * 60;
const timelineLabels = ["12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "00:00", "02:00"];
function timelinePosition(time: string) {
  let minute = minutesAfterMidnight(time);
  if (minute < timelineStart) minute += 24 * 60;
  return ((minute - timelineStart) / timelineMinutes) * 100;
}

function timelineWidth(start: string, end: string) {
  const startPosition = timelinePosition(start);
  const endPosition = timelinePosition(end);
  const adjustedEnd = endPosition < startPosition ? endPosition + 100 : endPosition;
  return Math.max(2, adjustedEnd - startPosition);
}

function DemoDataNotice() {
  return (
    <p
      role="status"
      className="border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-xs leading-5 text-amber-100/80"
    >
      Preview only: all showtimes and conflicts below are sample reference data.
      The admin showtime API is not connected; changes are not saved and this
      preview cannot prevent real scheduling conflicts.
    </p>
  );
}

function DateSelector({
  selectedDate,
  onSelect,
}: {
  selectedDate: string;
  onSelect: (date: string) => void;
}) {
  return (
    <nav
      aria-label="Schedule date"
      className="grid min-w-[700px] grid-cols-7 border border-white/[0.08] bg-[#151311]"
    >
      {demoShowtimeWeek.map((date) => {
        const isSelected = selectedDate === date;
        return (
          <button
            type="button"
            key={date}
            aria-pressed={isSelected}
            onClick={() => onSelect(date)}
            className={`flex min-h-[58px] flex-col items-center justify-center border-b-2 px-2 text-center transition ${
              isSelected
                ? "border-orange-500 bg-orange-500/[0.07] text-orange-200"
                : "border-transparent text-stone-300 hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">
              {formatDemoDate(date, { weekday: "short", day: "2-digit" })}
            </span>
            <span className="mt-1 text-[10px] text-stone-400">
              {showtimeCount(date)} sample shows
            </span>
          </button>
        );
      })}
    </nav>
  );
}

function ShowtimeTimeline({
  date,
  theater,
  onSelectShowtime,
}: {
  date: string;
  theater: string;
  onSelectShowtime: (showtime: AdminShowtime) => void;
}) {
  const showtimes = theater === "Zamalek" ? getDemoShowtimes(date) : [];

  return (
    <section
      aria-label="Showtime timeline"
      className="overflow-hidden border border-white/[0.08] bg-[#151311]"
    >
      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[116px_minmax(0,1fr)] border-b border-white/[0.07]">
            <div className="border-r border-white/[0.07]" />
            <div className="grid grid-cols-7">
              {timelineLabels.map((label, index) => (
                <span
                  key={`${label}-${index}`}
                  className="py-3 text-center font-mono text-[10px] text-stone-400"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
          {demoHalls.map((hall) => {
            const hallShowtimes = showtimes.filter(
              (showtime) => showtime.hallId === hall.id,
            );
            return (
              <div
                key={hall.id}
                className="grid min-h-[67px] grid-cols-[116px_minmax(0,1fr)] border-b border-white/[0.05] last:border-b-0"
              >
                <div className="flex flex-col justify-center border-r border-white/[0.07] px-3">
                  <span className="text-xs font-semibold uppercase text-stone-200">
                    {hall.name}
                  </span>
                  <span className="mt-1 text-[10px] text-stone-500">
                    {hall.capacity} seats
                  </span>
                </div>
                <div
                  className="relative my-1.5"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to right, transparent 0, transparent calc(14.285% - 1px), rgb(255 255 255 / 0.045) calc(14.285% - 1px), rgb(255 255 255 / 0.045) 14.285%)",
                  }}
                >
                  {hallShowtimes.map((showtime) => {
                    const left = timelinePosition(showtime.startsAt);
                    const width = timelineWidth(showtime.startsAt, showtime.endsAt);
                    const cleaningWidth = (20 / timelineMinutes) * 100;
                    return (
                      <div
                        key={showtime.id}
                        className="absolute top-2 flex h-[48px] min-w-0"
                        style={{ left: `${left}%`, width: `${width + cleaningWidth}%` }}
                        title={`${showtime.movie}, ${showtime.startsAt}–${showtime.endsAt}; sample schedule`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectShowtime(showtime)}
                          className="min-w-0 flex-1 overflow-hidden border border-white/[0.08] bg-[#292522] px-2 py-1.5 text-left hover:border-orange-400/40 hover:bg-[#302820] focus-visible:outline focus-visible:outline-1 focus-visible:outline-orange-400"
                          style={{ width: `${(width / (width + cleaningWidth)) * 100}%` }}
                          aria-label={`View ${showtime.movie} showtime details, ${showtime.startsAt} to ${showtime.endsAt}`}
                        >
                          <span className="block truncate text-left text-[10px] font-semibold text-stone-100">
                            {showtime.movie}
                          </span>
                          <p className="mt-0.5 truncate font-mono text-[9px] text-stone-400">
                            {showtime.startsAt}–{showtime.endsAt}
                          </p>
                          <span className="mt-1 block h-0.5 bg-white/10">
                            <span
                              className="block h-full bg-[#f2601e]"
                              style={{ width: `${showtime.soldPercent}%` }}
                            />
                          </span>
                        </button>
                        <span
                          aria-label="20 minute cleaning interval"
                          className="w-[8px] shrink-0 border-y border-r border-amber-500/15"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(135deg, rgb(251 191 36 / 0.25) 0, rgb(251 191 36 / 0.25) 2px, transparent 2px, transparent 5px)",
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-white/[0.06] px-3 py-3 text-[10px] text-stone-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 border border-white/10 bg-[#292522]" />
          Showtime (bar = seats sold)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-3 border border-amber-500/15 bg-[repeating-linear-gradient(135deg,rgba(251,191,36,0.3)_0,rgba(251,191,36,0.3)_2px,transparent_2px,transparent_5px)]" />
          20-min cleaning
        </span>
        <span>Sample schedule — no live availability</span>
      </div>
    </section>
  );
}

function ShowtimeTable({
  date,
  theater,
  onSelectShowtime,
}: {
  date: string;
  theater: string;
  onSelectShowtime: (showtime: AdminShowtime) => void;
}) {
  const showtimes = theater === "Zamalek" ? getDemoShowtimes(date) : [];

  return (
    <div className="overflow-x-auto border border-white/[0.08] bg-[#151311]">
      {showtimes.length ? (
        <table className="admin-data-table w-full min-w-[760px] text-left">
          <thead>
            <tr className="text-[10px] font-medium uppercase tracking-[0.12em] text-stone-400">
              <th scope="col">Time</th>
              <th scope="col">Movie</th>
              <th scope="col">Hall</th>
              <th scope="col">Sold</th>
              <th scope="col">Status</th>
              <th scope="col">Reference</th>
            </tr>
          </thead>
          <tbody>
            {showtimes.map((showtime) => (
              <tr key={showtime.id} className="text-xs text-stone-300">
                <td className="whitespace-nowrap font-mono text-stone-200">
                  {showtime.startsAt}–{showtime.endsAt}
                </td>
                <th scope="row" className="min-w-[200px] text-left font-medium text-stone-100">
                  <button
                    type="button"
                    onClick={() => onSelectShowtime(showtime)}
                    className="text-left hover:text-orange-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-orange-400"
                    aria-label={`View ${showtime.movie} showtime details`}
                  >
                    {showtime.movie}
                  </button>
                </th>
                <td className="whitespace-nowrap">{showtime.hall}</td>
                <td className="min-w-[150px]">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 flex-1 bg-white/10">
                      <span
                        className="block h-full bg-[#f2601e]"
                        style={{ width: `${showtime.soldPercent}%` }}
                      />
                    </span>
                    <span className="w-8 text-right tabular-nums">
                      {showtime.soldPercent}%
                    </span>
                  </div>
                </td>
                <td>
                  <span className="inline-flex border border-emerald-500/20 bg-emerald-500/[0.08] px-2 py-1 text-[10px] font-medium text-emerald-200">
                    Sample
                  </span>
                </td>
                <td className="text-[10px] text-stone-500">Not connected</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="px-5 py-12 text-center text-sm text-stone-400">
          No sample schedule is configured for {theater}. The live theater and
          showtime service is not connected to this preview.
        </p>
      )}
    </div>
  );
}

export function AdminShowtimesPage() {
  const [selectedDate, setSelectedDate] = useState<string>(demoShowtimeWeek[0]);
  const [selectedTheater, setSelectedTheater] =
    useState<(typeof demoTheaters)[number]>("Zamalek");
  const [view, setView] = useState<"timeline" | "list">("timeline");
  const [selectedShowtime, setSelectedShowtime] =
    useState<AdminShowtime | null>(null);

  function selectDate(date: string) {
    setSelectedDate(date);
    setSelectedShowtime(null);
  }

  function selectTheater(theater: (typeof demoTheaters)[number]) {
    setSelectedTheater(theater);
    setSelectedShowtime(null);
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4">
      <DemoDataNotice />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
            Maqady {selectedTheater} ·{" "}
            {formatDemoDate(selectedDate, {
              weekday: "short",
              day: "2-digit",
              month: "short",
            })}
          </p>
          <h1 className="font-admin-display mt-1 text-5xl font-bold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
            Showtimes
          </h1>
          <p className="mt-2 text-xs text-stone-400">
            {showtimeCount(selectedDate)} sample showtimes · 6 halls
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Schedule view"
            className="flex border border-white/[0.1] bg-[#151311] p-0.5"
          >
            <button
              type="button"
              aria-pressed={view === "timeline"}
              onClick={() => setView("timeline")}
              className={`inline-flex min-h-9 items-center gap-2 px-3 text-xs ${
                view === "timeline"
                  ? "bg-stone-100 font-semibold text-stone-900"
                  : "text-stone-300 hover:bg-white/[0.05]"
              }`}
            >
              <Rows3 aria-hidden="true" className="size-3.5" />
              Timeline
            </button>
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`inline-flex min-h-9 items-center gap-2 px-3 text-xs ${
                view === "list"
                  ? "bg-stone-100 font-semibold text-stone-900"
                  : "text-stone-300 hover:bg-white/[0.05]"
              }`}
            >
              <List aria-hidden="true" className="size-3.5" />
              List
            </button>
          </div>
          <Link
            href="/admin/showtimes/new"
            className="inline-flex min-h-10 items-center gap-2 border border-[#f2601e] bg-[#f2601e] px-4 text-sm font-bold text-[#0d0b0a] hover:bg-[#ff7a3d]"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            New showtime
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Theater"
          className="flex flex-wrap border border-white/[0.1] bg-[#151311]"
        >
          {demoTheaters.map((theater) => (
            <button
              type="button"
              key={theater}
              aria-pressed={selectedTheater === theater}
              onClick={() => selectTheater(theater)}
              className={`min-h-9 px-3 text-xs font-medium ${
                selectedTheater === theater
                  ? "bg-stone-100 text-stone-900"
                  : "text-stone-300 hover:bg-white/[0.05]"
              }`}
            >
              {theater}
            </button>
          ))}
        </div>
        <p className="inline-flex items-center gap-2 text-[10px] text-stone-500">
          <Clock3 aria-hidden="true" className="size-3.5" />
          Times shown in Cairo local time
        </p>
      </div>

      <div className="overflow-x-auto">
        <DateSelector selectedDate={selectedDate} onSelect={selectDate} />
      </div>

      {view === "timeline" ? (
        <ShowtimeTimeline
          date={selectedDate}
          theater={selectedTheater}
          onSelectShowtime={setSelectedShowtime}
        />
      ) : (
        <ShowtimeTable
          date={selectedDate}
          theater={selectedTheater}
          onSelectShowtime={setSelectedShowtime}
        />
      )}
      <AdminShowtimeDetailDrawer
        showtime={selectedShowtime}
        date={selectedDate}
        theater={selectedTheater}
        onClose={() => setSelectedShowtime(null)}
      />
    </div>
  );
}

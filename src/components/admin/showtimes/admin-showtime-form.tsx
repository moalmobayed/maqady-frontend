"use client";

import { AlertCircle, ArrowLeft, CalendarDays, Check, Clock3 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  demoHalls,
  demoMovies,
  demoShowtimeWeek,
  demoTheaters,
  formatDemoDate,
  formatDuration,
  hasDemoConflict,
} from "@/lib/admin/showtimes/demo-data";

const formDates = demoShowtimeWeek.slice(0, 5);
const suggestedTimes = ["13:00", "16:00", "16:45", "17:15", "18:45", "20:15", "21:30", "23:20"];

function PreviewNotice() {
  return (
    <p
      role="status"
      className="border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-xs leading-5 text-amber-100/80"
    >
      Preview only: selections and availability use sample reference data. No
      showtime will be saved, and real conflicts must be checked by the admin
      service before creation is enabled.
    </p>
  );
}

function SectionLabel({
  step,
  children,
}: {
  step: number;
  children: React.ReactNode;
}) {
  return (
    <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-300">
      {step} · {children}
    </h2>
  );
}

export function AdminShowtimeForm() {
  const [movieId, setMovieId] = useState<string>(demoMovies[0].id);
  const [theater, setTheater] =
    useState<(typeof demoTheaters)[number]>("Zamalek");
  const [hallId, setHallId] = useState<number>(4);
  const [selectedDates, setSelectedDates] = useState<string[]>([
    ...formDates,
  ]);
  const [startTime, setStartTime] = useState("20:15");
  const [prices, setPrices] = useState({ front: "150", middle: "190", back: "230" });
  const [allowReserve, setAllowReserve] = useState(false);
  const [skipConflicts, setSkipConflicts] = useState(true);
  const [preview, setPreview] = useState<{
    included: string[];
    blocked: string[];
  } | null>(null);

  const movie = demoMovies.find((item) => item.id === movieId) ?? demoMovies[0];
  const selectedHall = demoHalls.find((hall) => hall.id === hallId) ?? demoHalls[0];
  const availability = useMemo(
    () =>
      formDates.map((date) => ({
        date,
        conflict: hasDemoConflict({
          hallId,
          date,
          startTime,
          runtimeMinutes: movie.runtimeMinutes,
        }),
      })),
    [hallId, movie.runtimeMinutes, startTime],
  );
  const selectedAvailability = availability.filter(({ date }) =>
    selectedDates.includes(date),
  );
  const selectedConflicts = selectedAvailability.filter(
    ({ conflict }) => conflict,
  ).length;
  const possibleDates = selectedAvailability.length - selectedConflicts;

  function toggleDate(date: string) {
    setSelectedDates((current) =>
      current.includes(date)
        ? current.filter((item) => item !== date)
        : [...current, date].sort(),
    );
    setPreview(null);
  }

  function selectTime(time: string) {
    setStartTime(time);
    setPreview(null);
  }

  function createPreview() {
    const included = selectedAvailability
      .filter(({ conflict }) => !conflict || !skipConflicts)
      .map(({ date }) => date);
    const blocked = selectedAvailability
      .filter(({ conflict }) => conflict)
      .map(({ date }) => date);
    setPreview({ included, blocked });
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-4">
      <PreviewNotice />
      <Link
        href="/admin/showtimes"
        className="inline-flex items-center gap-2 text-xs text-stone-300 hover:text-white"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Schedule
      </Link>
      <header>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
          Operations · Showtimes
        </p>
        <h1 className="font-admin-display mt-1 text-5xl font-bold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
          New Showtime
        </h1>
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <section className="space-y-5 border border-white/[0.08] bg-[#151311] p-4 sm:p-5">
          <div>
            <SectionLabel step={1}>Movie</SectionLabel>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {demoMovies.map((item, index) => {
                const isSelected = movieId === item.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setMovieId(item.id);
                      setPreview(null);
                    }}
                    className={`flex min-h-[58px] items-center gap-2 border p-2 text-left transition ${
                      isSelected
                        ? "border-orange-500/60 bg-orange-500/[0.08]"
                        : "border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-8 shrink-0 items-center justify-center font-admin-display text-sm ${
                        [
                          "bg-orange-950 text-orange-200",
                          "bg-blue-950 text-blue-200",
                          "bg-rose-950 text-rose-200",
                          "bg-sky-950 text-sky-200",
                        ][index % 4]
                      }`}
                    >
                      {item.title.slice(0, 1)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-semibold text-stone-100">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-stone-400">
                        {item.runtimeMinutes} min
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
            <div>
              <SectionLabel step={2}>Theater</SectionLabel>
              <div className="flex flex-wrap gap-1.5">
                {demoTheaters.map((item) => (
                  <button
                    type="button"
                    key={item}
                    aria-pressed={theater === item}
                    onClick={() => {
                      setTheater(item);
                      setPreview(null);
                    }}
                    className={`min-h-9 border px-3 text-[11px] ${
                      theater === item
                        ? "border-white bg-stone-100 font-semibold text-stone-900"
                        : "border-white/[0.1] text-stone-300 hover:border-white/25"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <SectionLabel step={3}>Hall</SectionLabel>
              <div className="grid grid-cols-3 gap-1.5">
                {demoHalls.map((hall) => (
                  <button
                    type="button"
                    key={hall.id}
                    aria-pressed={hallId === hall.id}
                    onClick={() => {
                      setHallId(hall.id);
                      setPreview(null);
                    }}
                    className={`min-h-9 border text-xs ${
                      hallId === hall.id
                        ? "border-white bg-stone-100 font-semibold text-stone-900"
                        : "border-white/[0.1] text-stone-300 hover:border-white/25"
                    }`}
                  >
                    {hall.id}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <SectionLabel step={4}>Dates</SectionLabel>
              <span className="mb-2 text-[10px] text-orange-300">
                Preview this week
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {formDates.map((date) => {
                const isSelected = selectedDates.includes(date);
                const day = formatDemoDate(date, {
                  weekday: "short",
                  day: "2-digit",
                }).split(" ");
                return (
                  <button
                    type="button"
                    key={date}
                    aria-pressed={isSelected}
                    onClick={() => toggleDate(date)}
                    className={`flex min-h-[54px] flex-col items-center justify-center border px-1 ${
                      isSelected
                        ? "border-orange-500/70 bg-orange-500/[0.08] text-stone-100"
                        : "border-white/[0.1] text-stone-400 hover:border-white/25"
                    }`}
                  >
                    <span className="text-[9px] uppercase">{day[0]}</span>
                    <span className="font-admin-display text-lg leading-5">
                      {day[1]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <SectionLabel step={5}>Starts at</SectionLabel>
            <div className="mb-2 flex min-h-10 items-center gap-2 border border-white/[0.1] bg-[#100e0d] px-2.5">
              <input
                type="time"
                aria-label="Showtime start time"
                value={startTime}
                onChange={(event) => selectTime(event.target.value)}
                className="min-w-0 bg-transparent font-mono text-sm text-stone-100 outline-none [color-scheme:dark]"
              />
              <Clock3 aria-hidden="true" className="size-4 text-stone-400" />
              <span className="ml-auto text-[10px] text-stone-500">
                {formatDuration(movie.runtimeMinutes)} + 20 min cleaning
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {suggestedTimes.map((time) => (
                <button
                  type="button"
                  key={time}
                  aria-pressed={startTime === time}
                  onClick={() => selectTime(time)}
                  className={`min-h-8 border px-2 text-[10px] font-mono ${
                    startTime === time
                      ? "border-orange-500/60 bg-orange-500/[0.08] text-orange-100"
                      : "border-white/[0.1] text-stone-300 hover:border-white/25"
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
          </div>

          <div>
            <SectionLabel step={6}>Prices · {selectedHall.name}</SectionLabel>
            <div className="grid grid-cols-3 gap-2">
              {(["front", "middle", "back"] as const).map((zone) => (
                <label
                  key={zone}
                  className="flex min-w-0 items-center gap-2 border border-white/[0.1] px-2.5 py-2"
                >
                  <span className="min-w-0 flex-1 text-[10px] capitalize text-stone-400">
                    {zone}
                    <span className="ml-1 text-stone-500">EGP</span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label={`${zone} seat price in EGP`}
                    value={prices[zone]}
                    onChange={(event) => {
                      setPrices((current) => ({
                        ...current,
                        [zone]: event.target.value,
                      }));
                      setPreview(null);
                    }}
                    className="w-14 bg-transparent text-right font-mono text-xs text-stone-100 outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-stone-300">
            <input
              type="checkbox"
              checked={allowReserve}
              onChange={(event) => setAllowReserve(event.target.checked)}
              className="mt-0.5 accent-[#f2601e]"
            />
            Allow reserve now, pay at the cinema
          </label>
        </section>

        <aside className="space-y-4 border border-orange-500/20 bg-[#151311] p-4 sm:p-5 xl:sticky xl:top-24">
          <div>
            <h2 className="font-admin-display text-xl font-bold uppercase text-stone-100">
              Availability check
            </h2>
            <p className="mt-1 text-[11px] leading-5 text-stone-400">
              {movie.title} ({formatDuration(movie.runtimeMinutes)} + 20 min
              cleaning) · Maqady {theater} · {selectedHall.name} · starts at{" "}
              {startTime}
            </p>
          </div>

          <div className="space-y-1.5" aria-live="polite">
            {selectedAvailability.length ? (
              selectedAvailability.map(({ date, conflict }) => (
                <div
                  key={date}
                  className={`flex gap-2.5 border-l-2 px-2.5 py-2 ${
                    conflict
                      ? "border-rose-400 bg-rose-400/[0.06]"
                      : "border-emerald-400 bg-emerald-400/[0.06]"
                  }`}
                >
                  {conflict ? (
                    <AlertCircle
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 text-rose-300"
                    />
                  ) : (
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 text-emerald-300"
                    />
                  )}
                  <div>
                    <p className="text-[11px] font-semibold text-stone-100">
                      {formatDemoDate(date, {
                        weekday: "short",
                        day: "2-digit",
                        month: "short",
                      })}{" "}
                      · {conflict ? "Sample conflict" : "Sample available"}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-4 text-stone-400">
                      {conflict
                        ? `Overlaps The Passage at 20:30–23:00, including its 20-minute cleaning gap.`
                        : "No sample showtime is scheduled in this hall within 20 minutes."}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="border border-white/[0.08] px-3 py-5 text-center text-xs text-stone-400">
                Select at least one date to preview availability.
              </p>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-300">
              {selectedHall.name} on {formatDemoDate(formDates[0], {
                weekday: "short",
                day: "2-digit",
                month: "short",
              })}
            </h3>
            <div className="relative h-12 border border-white/[0.08] bg-[#100e0d]">
              <div className="absolute inset-x-0 top-1/2 border-t border-white/[0.08]" />
              {selectedAvailability[0]?.conflict && (
                <span
                  aria-label="Sample conflicting showtime from 20:30 to 23:00"
                  className="absolute inset-y-2 left-[61%] flex w-[22%] items-center justify-center overflow-hidden border border-rose-400/40 bg-rose-400/20 px-1 text-[8px] text-rose-100"
                >
                  The Passage
                </span>
              )}
              <span className="absolute bottom-1 left-2 text-[8px] text-stone-500">
                12:00
              </span>
              <span className="absolute bottom-1 left-[38%] text-[8px] text-stone-500">
                16:00
              </span>
              <span className="absolute bottom-1 left-[66%] text-[8px] text-stone-500">
                20:00
              </span>
              <span className="absolute bottom-1 right-2 text-[8px] text-stone-500">
                02:00
              </span>
            </div>
          </div>

          <div>
            <h3 className="mb-2 inline-flex items-center gap-2 text-[11px] font-semibold text-stone-200">
              Free sample starts in {selectedHall.name}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {suggestedTimes
                .filter(
                  (time) =>
                    !hasDemoConflict({
                      hallId,
                      date: selectedAvailability[0]?.date ?? formDates[0],
                      startTime: time,
                      runtimeMinutes: movie.runtimeMinutes,
                    }),
                )
                .map((time) => (
                  <button
                    type="button"
                    key={time}
                    onClick={() => selectTime(time)}
                    aria-pressed={startTime === time}
                    className={`inline-flex min-h-8 items-center gap-1 border px-2 text-[10px] font-mono ${
                      startTime === time
                        ? "border-emerald-500/40 bg-emerald-500/[0.1] text-emerald-200"
                        : "border-emerald-500/20 bg-emerald-500/[0.04] text-emerald-200 hover:bg-emerald-500/[0.1]"
                    }`}
                  >
                    <Check aria-hidden="true" className="size-3" />
                    {time}
                  </button>
                ))}
              {!suggestedTimes.some(
                (time) =>
                  !hasDemoConflict({
                    hallId,
                    date: selectedAvailability[0]?.date ?? formDates[0],
                    startTime: time,
                    runtimeMinutes: movie.runtimeMinutes,
                  }),
              ) && (
                <p className="text-[10px] text-stone-500">
                  No free sample start times for this movie and hall.
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-white/[0.08] pt-3">
            <p className="text-[11px] text-stone-300">
              {possibleDates} of {selectedAvailability.length} selected dates
              fit sample availability
              {selectedConflicts > 0 && (
                <span className="text-stone-500">
                  {" "}
                  · {selectedConflicts} conflict
                  {selectedConflicts === 1 ? "" : "s"}
                </span>
              )}
            </p>
            <label className="mt-2 flex cursor-pointer items-start gap-2 text-[10px] leading-4 text-stone-400">
              <input
                type="checkbox"
                checked={skipConflicts}
                onChange={(event) => {
                  setSkipConflicts(event.target.checked);
                  setPreview(null);
                }}
                className="mt-0.5 accent-[#f2601e]"
              />
              Exclude dates with sample conflicts from this preview
            </label>
          </div>

          <button
            type="button"
            disabled={selectedDates.length === 0}
            onClick={createPreview}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-[#f2601e] bg-[#f2601e] px-4 text-sm font-bold text-[#0d0b0a] hover:bg-[#ff7a3d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            Preview {skipConflicts ? possibleDates : selectedAvailability.length}{" "}
            showtime{(skipConflicts ? possibleDates : selectedAvailability.length) === 1 ? "" : "s"}
          </button>

          {preview && (
            <div
              role="status"
              className="border border-sky-400/20 bg-sky-400/[0.05] p-3 text-[11px] leading-5 text-sky-100/90"
            >
              Preview contains {preview.included.length} proposed showtime
              {preview.included.length === 1 ? "" : "s"}
              {preview.blocked.length
                ? `, with ${preview.blocked.length} sample conflict${preview.blocked.length === 1 ? "" : "s"} flagged`
                : ""}
              . Nothing was saved. Prices, pay-at-cinema{" "}
              {allowReserve ? "enabled" : "disabled"}, and scheduling must be
              confirmed by the showtime service.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

"use client";

import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  LoaderCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  demoTheaters,
  formatDemoDate,
  formatDuration,
} from "@/lib/admin/showtimes/demo-data";
import type { AdminShowtimeCheckResult } from "@/lib/admin/showtimes/types";

const formDates = [
  "2026-12-10",
  "2026-12-11",
  "2026-12-12",
  "2026-12-13",
  "2026-12-14",
  "2026-12-15",
  "2026-12-16",
];
const formMovies = [
  { id: "mahmoud", backendId: 1, title: "Mahmoud El Tany", runtimeMinutes: 150 },
  { id: "matloub", backendId: 2, title: "Matloub Aaeleyan", runtimeMinutes: 135 },
  { id: "wala", backendId: 5, title: "Wala Kan Ala El-Bal", runtimeMinutes: 105 },
  { id: "naseeb", backendId: 8, title: "Naseeb", runtimeMinutes: 135 },
];
const formHalls = [
  { id: 1, name: "Hall 1", capacity: 192 },
  { id: 2, name: "Hall 2", capacity: 192 },
  { id: 3, name: "Hall 3", capacity: 192 },
  { id: 4, name: "Hall 4", capacity: 192 },
  { id: 5, name: "Hall 5", capacity: 192 },
  { id: 6, name: "Hall 6", capacity: 192 },
  { id: 7, name: "Hall 7", capacity: 192 },
  { id: 8, name: "Hall 8", capacity: 192 },
  { id: 72, name: "Hall 9", capacity: 192 },
  { id: 73, name: "Hall 10", capacity: 192 },
];

function getSuggestionTime(value: unknown): string | null {
  if (typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return value;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const suggestion = value as Record<string, unknown>;
  if (
    typeof suggestion.startTime === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(suggestion.startTime)
  ) {
    return suggestion.startTime;
  }
  if (typeof suggestion.startsAt === "string") {
    const time = suggestion.startsAt.slice(11, 16);
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return time;
  }
  return null;
}

function PreviewNotice() {
  return (
    <p
      role="status"
      className="border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-xs leading-5 text-amber-100/80"
    >
      Availability is checked by the live admin service. Movie and hall
      selectors use the currently supported choices.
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
  const createRequestRef = useRef<{ signature: string; key: string } | null>(
    null,
  );
  const [movieId, setMovieId] = useState<string>("matloub");
  const [theater, setTheater] =
    useState<(typeof demoTheaters)[number]>("VOX City Centre Almaza");
  const [hallId, setHallId] = useState<number>(73);
  const [selectedDates, setSelectedDates] = useState<string[]>(["2026-12-16"]);
  const [startTime, setStartTime] = useState("15:00");
  const [prices, setPrices] = useState({ front: "180", middle: "180", back: "180" });
  const [skipConflicts, setSkipConflicts] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<{
    createdCount: number;
    skippedCount: number;
  } | null>(null);
  const [availabilityState, setAvailabilityState] = useState<{
    key: string;
    data?: AdminShowtimeCheckResult;
    error?: string;
  } | null>(null);

  const movie = formMovies.find((item) => item.id === movieId) ?? formMovies[0];
  const selectedHall = formHalls.find((hall) => hall.id === hallId) ?? formHalls[0];
  const movieBackendId = movie.backendId;
  const availabilityKey = JSON.stringify([
    movieBackendId,
    hallId,
    selectedDates,
    startTime,
  ]);
  const currentAvailability =
    availabilityState?.key === availabilityKey ? availabilityState.data : undefined;
  const availabilityError =
    availabilityState?.key === availabilityKey ? availabilityState.error : undefined;
  const selectedAvailability = currentAvailability?.results ?? [];
  const selectedConflicts = selectedAvailability.filter(
    (result) => result.result !== "available",
  ).length;
  const possibleDates = selectedAvailability.length - selectedConflicts;
  const authoritativeSuggestions = [
    ...new Set(
      selectedAvailability.flatMap((result) =>
        result.suggestions
          .map(getSuggestionTime)
          .filter((time): time is string => time !== null),
      ),
    ),
  ];
  const checkingAvailability =
    selectedDates.length > 0 && availabilityState?.key !== availabilityKey;

  useEffect(() => {
    if (!selectedDates.length) return;
    const controller = new AbortController();
    fetch("/api/admin/showtime-checks", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        movieId: movieBackendId,
        hallId,
        dates: selectedDates,
        startTime,
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.message ?? "Couldn't check showtime availability.");
        }
        setAvailabilityState({ key: availabilityKey, data: payload as AdminShowtimeCheckResult });
      })
      .catch((caught: unknown) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setAvailabilityState({
          key: availabilityKey,
          error: caught instanceof Error
            ? caught.message
            : "Couldn't check showtime availability.",
        });
      });
    return () => controller.abort();
  }, [availabilityKey, hallId, movieBackendId, selectedDates, startTime]);

  function toggleDate(date: string) {
    setSelectedDates((current) =>
      current.includes(date)
        ? current.filter((item) => item !== date)
        : [...current, date].sort(),
    );
    setSubmitResult(null);
  }

  function selectTime(time: string) {
    setStartTime(time);
    setSubmitResult(null);
  }

  async function createShowtimes() {
    if (!currentAvailability || availabilityError || checkingAvailability) {
      setSubmitError("Wait for the live availability check to complete before creating showtimes.");
      return;
    }
    if (!skipConflicts && selectedConflicts > 0) {
      setSubmitError("Some selected dates are unavailable. Enable skip unavailable dates or change your schedule.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    setSubmitResult(null);
    const money = (value: string) => ({
      amount: Math.round((Number(value) || 0) * 100),
      currency: "EGP",
    });
    const requestBody = {
      movieId: movieBackendId,
      hallId,
      dates: selectedDates,
      startTime,
      prices: {
        front: money(prices.front),
        middle: money(prices.middle),
        back: money(prices.back),
      },
      skipUnavailable: skipConflicts,
    };
    const signature = JSON.stringify(requestBody);
    const requestKey =
      createRequestRef.current?.signature === signature
        ? createRequestRef.current.key
        : crypto.randomUUID();
    createRequestRef.current = { signature, key: requestKey };
    try {
      const response = await fetch("/api/admin/showtimes", {
        method: "POST",
        cache: "no-store",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": requestKey,
        },
        body: JSON.stringify(requestBody),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "The showtime could not be created.");
      setSubmitResult({
        createdCount: payload.createdCount,
        skippedCount: payload.skippedCount,
      });
      createRequestRef.current = null;
    } catch (caught) {
      setSubmitError(caught instanceof Error ? caught.message : "The showtime could not be created.");
    } finally {
      setSubmitting(false);
    }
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
              {formMovies.map((item, index) => {
                const isSelected = movieId === item.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setMovieId(item.id);
                      setSubmitResult(null);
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
                      setSubmitResult(null);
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
                {formHalls.map((hall) => (
                  <button
                    type="button"
                    key={hall.id}
                    aria-pressed={hallId === hall.id}
                    onClick={() => {
                      setHallId(hall.id);
                      setSubmitResult(null);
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
                Select schedule dates
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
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
                      setSubmitResult(null);
                    }}
                    className="w-14 bg-transparent text-right font-mono text-xs text-stone-100 outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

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

          {checkingAvailability && (
            <p role="status" className="flex items-center gap-2 border border-white/[0.08] px-3 py-4 text-xs text-stone-400">
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Checking selected dates with the showtime service...
            </p>
          )}
          {availabilityError && (
            <p role="alert" className="border border-red-500/25 bg-red-500/[0.06] px-3 py-4 text-xs text-red-200">
              {availabilityError}
            </p>
          )}
          {!selectedDates.length && (
            <p className="border border-white/[0.08] px-3 py-5 text-center text-xs text-stone-400">
              Select at least one date to check availability.
            </p>
          )}
          {!checkingAvailability && !availabilityError && selectedAvailability.length > 0 && (
            <div className="space-y-1.5" aria-live="polite">
              {selectedAvailability.map((result) => {
                const available = result.result === "available";
                return (
                  <div
                    key={result.cinemaDate}
                    className={`flex gap-2.5 border-l-2 px-2.5 py-2 ${
                      available
                        ? "border-emerald-400 bg-emerald-400/[0.06]"
                        : "border-rose-400 bg-rose-400/[0.06]"
                    }`}
                  >
                    {available ? (
                      <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-rose-300" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold capitalize text-stone-100">
                        {formatDemoDate(result.cinemaDate, {
                          weekday: "short",
                          day: "2-digit",
                          month: "short",
                        })}{" "}
                        · {result.result.replaceAll("_", " ")}
                      </p>
                      <p className="mt-0.5 text-[10px] leading-4 text-stone-400">
                        {result.startsAt && result.endsAt
                          ? `${result.startsAt.slice(11, 16)}–${result.endsAt.slice(11, 16)}`
                          : "Schedule window is enforced by the showtime service"}
                        {result.conflicts.length > 0
                          ? ` · ${result.conflicts.length} conflict${result.conflicts.length === 1 ? "" : "s"}`
                          : ""}
                      </p>
                      {result.suggestions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {result.suggestions.map((suggestion, index) => {
                            const time = getSuggestionTime(suggestion);
                            return time ? (
                              <button
                                type="button"
                                key={`${time}-${index}`}
                                onClick={() => selectTime(time)}
                                className="min-h-7 border border-sky-400/30 px-2 font-mono text-[10px] text-sky-200 hover:bg-sky-400/10"
                              >
                                Try {time}
                              </button>
                            ) : (
                              <span key={index} className="text-[10px] text-sky-200">
                                Alternative available
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {authoritativeSuggestions.length > 0 && (
            <div>
              <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-300">
                Suggested start times
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {authoritativeSuggestions.map((time) => (
                  <button
                    type="button"
                    key={time}
                    onClick={() => selectTime(time)}
                    aria-pressed={startTime === time}
                    className="inline-flex min-h-8 items-center gap-1 border border-emerald-500/20 bg-emerald-500/[0.04] px-2 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/[0.1]"
                  >
                    <Check aria-hidden="true" className="size-3" />
                    {time}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-white/[0.08] pt-3">
            <p className="text-[11px] text-stone-300">
              {possibleDates} of {selectedAvailability.length} selected dates
              are available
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
                  setSubmitResult(null);
                }}
                className="mt-0.5 accent-[#f2601e]"
              />
              Skip unavailable dates (`skipUnavailable`)
            </label>
          </div>

          <button
            type="button"
            disabled={
              selectedDates.length === 0 ||
              submitting ||
              checkingAvailability ||
              Boolean(availabilityError) ||
              !currentAvailability ||
              (skipConflicts ? possibleDates === 0 : selectedConflicts > 0)
            }
            onClick={() => void createShowtimes()}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-[#f2601e] bg-[#f2601e] px-4 text-sm font-bold text-[#0d0b0a] hover:bg-[#ff7a3d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            {submitting
              ? "Creating..."
              : `Create ${skipConflicts ? possibleDates : selectedAvailability.length} showtime${(skipConflicts ? possibleDates : selectedAvailability.length) === 1 ? "" : "s"}`}
          </button>

          {submitError && (
            <p role="alert" className="border border-red-500/25 bg-red-500/[0.06] p-3 text-[11px] text-red-200">
              {submitError}
            </p>
          )}
          {submitResult && (
            <p role="status" className="border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-[11px] text-emerald-200">
              Created {submitResult.createdCount} showtime
              {submitResult.createdCount === 1 ? "" : "s"}; skipped {submitResult.skippedCount}.
            </p>
          )}

        </aside>
      </div>
    </div>
  );
}

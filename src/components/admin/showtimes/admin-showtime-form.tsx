"use client";

import { clock12 } from "@/lib/clock";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  LoaderCircle,
  Search,
} from "@/components/ui/icons";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  formatDemoDate,
  formatDuration,
} from "@/lib/admin/showtimes/demo-data";
import type {
  AdminShowtimeCheckResult,
  AdminShowtimeFormOptions,
  AdminShowtimeHallOption,
} from "@/lib/admin/showtimes/types";

/** How many cinema dates, from today, the date picker offers (the API takes up to 31). */
const DATE_COUNT = 14;
/** Above this many Now showing movies the picker gets a search box. */
const MOVIE_SEARCH_THRESHOLD = 6;
const OPTIONS_KEY = ["admin", "showtimes", "form-options"] as const;

const HALL_FORMAT_LABELS: Record<string, string> = {
  standard: "Standard",
  vip: "VIP",
  imax: "IMAX",
  dolby_atmos: "Dolby Atmos",
  "4dx": "4DX",
  screenx: "ScreenX",
  max: "MAX",
};

function hallFormatLabel(format: string) {
  return HALL_FORMAT_LABELS[format] ?? format.replaceAll("_", " ");
}

/** Today's calendar date in Cairo, `YYYY-MM-DD`. */
function cairoToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

/** `count` consecutive calendar dates starting at `first` (date strings, no clock time involved). */
function consecutiveDates(first: string, count: number) {
  const [year, month, day] = first.split("-").map(Number);
  return Array.from({ length: count }, (_, offset) =>
    new Date(Date.UTC(year, month - 1, day + offset)).toISOString().slice(0, 10),
  );
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", headers: { accept: "application/json" } });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === "object" && payload !== null && "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "The scheduling choices couldn't be loaded.";
    throw new Error(message);
  }
  return payload as T;
}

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
      Only Now showing movies and active halls can be scheduled. Availability
      is checked live by the showtime service.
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
  const [today] = useState(cairoToday);
  const formDates = consecutiveDates(today, DATE_COUNT);
  const [movieId, setMovieId] = useState<number | null>(null);
  const [movieSearch, setMovieSearch] = useState("");
  const [theaterId, setTheaterId] = useState<number | null>(null);
  const [hallId, setHallId] = useState<number | null>(null);
  const [selectedDates, setSelectedDates] = useState<string[]>(() => [today]);
  const [startTime, setStartTime] = useState("15:00");
  const [prices, setPrices] = useState({ front: "180", middle: "180", back: "180" });
  const [skipConflicts, setSkipConflicts] = useState(true);
  /** Bumped after a create so the availability check runs again on the new schedule. */
  const [checkRevision, setCheckRevision] = useState(0);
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

  const optionsQuery = useQuery({
    queryKey: OPTIONS_KEY,
    queryFn: () => fetchJson<AdminShowtimeFormOptions>("/api/admin/showtimes/options"),
  });
  const movies = optionsQuery.data?.movies ?? [];
  const theaters = optionsQuery.data?.theaters ?? [];
  const movie = movies.find((item) => item.id === movieId) ?? movies[0] ?? null;
  const theater =
    theaters.find((item) => item.id === theaterId) ??
    theaters.find((item) => item.status === "active") ??
    theaters[0] ??
    null;
  const theaterKey = theater?.id ?? null;
  const hallsQuery = useQuery({
    queryKey: [...OPTIONS_KEY, "halls", theaterKey],
    queryFn: () =>
      fetchJson<{ items: AdminShowtimeHallOption[] }>(
        `/api/admin/showtimes/options/halls?theaterId=${theaterKey}`,
      ).then((payload) => payload.items),
    enabled: theaterKey !== null,
  });
  const halls = hallsQuery.data ?? [];
  const selectedHall = halls.find((hall) => hall.id === hallId) ?? halls[0] ?? null;
  const movieSearchText = movieSearch.trim().toLowerCase();
  const visibleMovies = movieSearchText
    ? movies.filter((item) => item.title.toLowerCase().includes(movieSearchText))
    : movies;
  const movieBackendId = movie?.id ?? null;
  const selectedHallId = selectedHall?.id ?? null;
  const canCheck =
    selectedDates.length > 0 && movieBackendId !== null && selectedHallId !== null;
  const availabilityKey = JSON.stringify([
    movieBackendId,
    selectedHallId,
    selectedDates,
    startTime,
    checkRevision,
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
    canCheck && availabilityState?.key !== availabilityKey;
  /** The check finished and not one selected date is free. */
  const noFreeDates =
    !checkingAvailability && selectedAvailability.length > 0 && possibleDates === 0;

  useEffect(() => {
    if (!selectedDates.length || movieBackendId === null || selectedHallId === null) return;
    const controller = new AbortController();
    fetch("/api/admin/showtime-checks", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        movieId: movieBackendId,
        hallId: selectedHallId,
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
  }, [availabilityKey, movieBackendId, selectedDates, selectedHallId, startTime]);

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
    if (movieBackendId === null || selectedHallId === null) {
      setSubmitError("Choose a movie and an active hall first.");
      return;
    }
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
      hallId: selectedHallId,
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
      setCheckRevision((revision) => revision + 1);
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
            <div className="flex items-center justify-between gap-2">
              <SectionLabel step={1}>Movie</SectionLabel>
              {optionsQuery.data && (
                <span className="mb-2 text-[10px] text-stone-500">
                  {movies.length} now showing
                  {optionsQuery.data.comingSoonCount > 0 &&
                    ` · ${optionsQuery.data.comingSoonCount} coming soon (set to Now showing to schedule)`}
                </span>
              )}
            </div>
            {optionsQuery.isPending && (
              <p role="status" className="flex items-center gap-2 border border-white/[0.08] px-3 py-4 text-xs text-stone-400">
                <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
                Loading movies and theaters...
              </p>
            )}
            {optionsQuery.isError && (
              <p role="alert" className="flex flex-wrap items-center gap-2 border border-red-500/25 bg-red-500/[0.06] px-3 py-4 text-xs text-red-200">
                {optionsQuery.error.message}
                <button
                  type="button"
                  onClick={() => void optionsQuery.refetch()}
                  className="border border-red-300/30 px-2 py-1 text-[10px] hover:bg-red-400/10"
                >
                  Retry
                </button>
              </p>
            )}
            {optionsQuery.data && movies.length === 0 && (
              <p className="border border-white/[0.08] px-3 py-5 text-center text-xs text-stone-400">
                No movie is Now showing. Set a movie to Now showing before scheduling it.
              </p>
            )}
            {movies.length > MOVIE_SEARCH_THRESHOLD && (
              <label className="mb-2 flex min-h-10 items-center gap-2 border border-white/[0.1] bg-[#100e0d] px-2.5">
                <Search aria-hidden="true" className="size-4 text-stone-400" />
                <input
                  type="search"
                  aria-label="Search now showing movies"
                  placeholder={`Search ${movies.length} now showing movies`}
                  value={movieSearch}
                  onChange={(event) => setMovieSearch(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs text-stone-100 outline-none placeholder:text-stone-500"
                />
              </label>
            )}
            {movies.length > 0 && visibleMovies.length === 0 && (
              <p className="border border-white/[0.08] px-3 py-4 text-center text-xs text-stone-400">
                No now showing movie matches &ldquo;{movieSearch.trim()}&rdquo;.
              </p>
            )}
            <div className="grid max-h-[264px] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {visibleMovies.map((item, index) => {
                const isSelected = movie?.id === item.id;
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
                        {item.ageRating && ` · ${item.ageRating}`}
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
              {optionsQuery.data && theaters.length === 0 && (
                <p className="text-xs text-stone-400">No theaters yet.</p>
              )}
              <div className="flex flex-wrap gap-1.5">
                {theaters.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    aria-pressed={theater?.id === item.id}
                    onClick={() => {
                      setTheaterId(item.id);
                      setHallId(null);
                      setSubmitResult(null);
                    }}
                    className={`min-h-9 border px-3 text-[11px] ${
                      theater?.id === item.id
                        ? "border-white bg-stone-100 font-semibold text-stone-900"
                        : "border-white/[0.1] text-stone-300 hover:border-white/25"
                    }`}
                  >
                    {item.name}
                    {item.status !== "active" && (
                      <span className="ml-1.5 text-[9px] uppercase opacity-70">
                        {item.status.replaceAll("_", " ")}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <SectionLabel step={3}>Hall</SectionLabel>
              {theater && hallsQuery.isPending && (
                <p role="status" className="flex items-center gap-2 text-xs text-stone-400">
                  <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
                  Loading halls...
                </p>
              )}
              {hallsQuery.isError && (
                <p role="alert" className="text-xs text-red-200">
                  {hallsQuery.error.message}
                </p>
              )}
              {hallsQuery.data && halls.length === 0 && (
                <p className="border border-white/[0.08] px-3 py-3 text-xs leading-5 text-stone-400">
                  {theater?.name} has no active halls. Activate a hall in Theaters &amp; halls to schedule here.
                </p>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                {halls.map((hall) => {
                  const isSelected = selectedHall?.id === hall.id;
                  return (
                    <button
                      type="button"
                      key={hall.id}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setHallId(hall.id);
                        setSubmitResult(null);
                      }}
                      className={`flex min-h-11 flex-col items-start justify-center border px-2.5 py-1.5 text-left ${
                        isSelected
                          ? "border-white bg-stone-100 text-stone-900"
                          : "border-white/[0.1] text-stone-300 hover:border-white/25"
                      }`}
                    >
                      <span className="text-xs font-semibold">{hall.name}</span>
                      <span className="text-[10px] opacity-70">
                        {hallFormatLabel(hall.format)} · {hall.seatCount} seats
                      </span>
                    </button>
                  );
                })}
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
                {movie
                  ? `${formatDuration(movie.runtimeMinutes)} + 20 min cleaning`
                  : "Choose a movie"}
              </span>
            </div>
          </div>

          <div>
            <SectionLabel step={6}>
              Prices{selectedHall ? ` · ${selectedHall.name}` : ""}
            </SectionLabel>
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
              {movie
                ? `${movie.title} (${formatDuration(movie.runtimeMinutes)} + 20 min cleaning)`
                : "No movie selected"}{" "}
              · {theater?.name ?? "No theater selected"} ·{" "}
              {selectedHall
                ? `${selectedHall.name} (${hallFormatLabel(selectedHall.format)}, ${selectedHall.seatCount} seats)`
                : "No active hall selected"}{" "}
              · starts at {clock12(startTime)}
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
                          ? `${clock12(result.startsAt.slice(11, 16))}–${clock12(result.endsAt.slice(11, 16))}`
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
                                Try {clock12(time)}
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
                    {clock12(time)}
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
              <span>
                <span className="block font-semibold text-stone-300">
                  Skip dates that clash
                </span>
                <span className="mt-0.5 block text-stone-500">
                  On: create showtimes on the free dates and leave out the ones
                  that clash. Off: any clash stops the whole batch.
                </span>
              </span>
            </label>
          </div>

          <button
            type="button"
            disabled={
              selectedDates.length === 0 ||
              !movie ||
              !selectedHall ||
              submitting ||
              checkingAvailability ||
              Boolean(availabilityError) ||
              !currentAvailability ||
              (skipConflicts ? possibleDates === 0 : selectedConflicts > 0)
            }
            onClick={() => void createShowtimes()}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-[#f2601e] bg-[#f2601e] px-4 text-sm font-bold text-[#0d0b0a] hover:bg-[#ff7a3d] disabled:cursor-default disabled:border-white/[0.08] disabled:bg-[#2a2420] disabled:text-stone-500"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            {submitting
              ? "Creating..."
              : noFreeDates
              ? "No free dates to schedule"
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

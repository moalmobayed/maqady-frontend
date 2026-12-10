"use client";

import { clock12 } from "@/lib/clock";
import { CalendarDays } from "@/components/ui/icons";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminShowtimeItem, AdminShowtimesPage } from "@/lib/admin/showtimes/types";
import type { AdminMovieEditorState, AdminMovieShowtime } from "@/lib/admin/movies/types";
import type { TheatersData } from "@/lib/theaters/types";

const daysToShow = 3;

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

function nextDates(start: string, count: number) {
  const startTime = new Date(`${start}T00:00:00.000Z`).getTime();
  return Array.from({ length: count }, (_, index) =>
    new Date(startTime + index * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10),
  );
}

function soldBarColor(percent: number) {
  if (percent >= 85) return "bg-orange-500";
  if (percent < 30) return "bg-rose-400";
  return "bg-stone-400";
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-GB", {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(date);
}

async function loadDay(
  date: string,
  theaterId: number,
  movieId: number,
  signal: AbortSignal,
): Promise<{ items: AdminShowtimeItem[]; theaterName: string }> {
  const items: AdminShowtimeItem[] = [];
  let cursor: string | null = null;
  let theaterName = "";
  do {
    const params = new URLSearchParams({
      limit: "100",
      theaterId: String(theaterId),
      date,
    });
    if (cursor) params.set("cursor", cursor);
    const response = await fetch(`/api/admin/showtimes?${params}`, {
      cache: "no-store",
      signal,
    });
    const payload: unknown = await response.json();
    if (!response.ok) {
      const message =
        typeof payload === "object" &&
        payload !== null &&
        "message" in payload &&
        typeof payload.message === "string"
          ? payload.message
          : "Couldn't load the movie's showtimes.";
      throw new Error(message);
    }
    const page = payload as AdminShowtimesPage;
    theaterName = page.theater.name;
    items.push(
      ...page.items.filter(
        (item) =>
          item.movie.id === movieId &&
          item.status === "scheduled" &&
          !item.hasStarted &&
          !item.hasEnded,
      ),
    );
    cursor = page.nextCursor;
  } while (cursor);
  return { items, theaterName };
}

async function loadUpcomingShowtimes(
  movieId: number,
  signal: AbortSignal,
): Promise<AdminMovieShowtime[]> {
  const theatersResponse = await fetch("/api/theaters", {
    cache: "no-store",
    signal,
  });
  const theatersPayload: unknown = await theatersResponse.json();
  if (!theatersResponse.ok) {
    const message =
      typeof theatersPayload === "object" &&
      theatersPayload !== null &&
      "error" in theatersPayload &&
      typeof theatersPayload.error === "string"
        ? theatersPayload.error
        : "Couldn't load the theater list.";
    throw new Error(message);
  }
  const theaters = (theatersPayload as TheatersData).items;
  const days = nextDates(cairoToday(), daysToShow);
  const schedules = await Promise.all(
    theaters.flatMap((theater) =>
      days.map((date) =>
        loadDay(date, theater.id, movieId, signal),
      ),
    ),
  );
  return schedules
    .flatMap((schedule) =>
      schedule.items.map((showtime) => ({
        showtime,
        theaterName: schedule.theaterName,
      })),
    )
    .sort(
      (left, right) =>
        Date.parse(left.showtime.startsAt) -
        Date.parse(right.showtime.startsAt),
    )
    .map(({ showtime, theaterName }) =>
      mapShowtime(showtime, theaterName),
    );
}

function mapShowtime(
  showtime: AdminShowtimeItem,
  theaterName: string,
): AdminMovieShowtime {
  return {
    id: String(showtime.id),
    date: showtime.cinemaDate,
    time: clock12(showtime.startTime),
    theater: theaterName,
    hall: showtime.hall.name,
    format: showtime.hall.format,
    soldPercent: showtime.soldShare,
  };
}

export function AdminMovieShowtimesTab({
  movie,
}: {
  movie: AdminMovieEditorState;
}) {
  const persistedMovieId = movie.id;
  const [result, setResult] = useState<{
    movieId: number;
    showtimes?: AdminMovieShowtime[];
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (persistedMovieId === null) return;
    const controller = new AbortController();
    loadUpcomingShowtimes(persistedMovieId, controller.signal)
      .then((showtimes) => {
        setResult({
          movieId: persistedMovieId,
          showtimes,
        });
      })
      .catch((caught: unknown) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setResult({
          movieId: persistedMovieId,
          error:
            caught instanceof Error
              ? caught.message
              : "Couldn't load the movie's showtimes.",
        });
      });
    return () => controller.abort();
  }, [persistedMovieId]);

  const activeResult = result?.movieId === movie.id ? result : null;
  const showtimes = activeResult?.showtimes ?? [];
  const theaters = [...new Set(showtimes.map((showtime) => showtime.theater))];

  return (
    <section className="border border-white/[0.08] bg-[#151311]">
      <div className="flex flex-col gap-3 border-b border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-admin-display text-lg font-semibold uppercase tracking-wide text-stone-100">
              Upcoming showtimes
            </h2>
            <span className="text-[10px] text-stone-500">
              {showtimes.length}
            </span>
          </div>
          <p className="text-xs text-stone-400">
            {activeResult?.error
              ? "Showtime schedule could not be loaded."
              : !activeResult && movie.id !== null
                ? "Loading upcoming showtimes..."
                : `${showtimes.length} upcoming showtime${showtimes.length === 1 ? "" : "s"}${theaters.length ? ` in ${theaters.length} theater${theaters.length === 1 ? "" : "s"}` : ""} over the next ${daysToShow} days.`}
          </p>
        </div>
        <Link
          href="/admin/showtimes/new"
          className="inline-flex min-h-9 items-center justify-center gap-2 bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-accent"
        >
          <CalendarDays aria-hidden="true" className="size-3.5" />
          Schedule showtimes
        </Link>
      </div>

      {movie.id === null ? (
        <div className="px-6 py-14 text-center">
          <CalendarDays aria-hidden="true" className="mx-auto size-8 text-stone-600" />
          <p className="mt-3 text-sm text-stone-300">Save this movie first</p>
          <p className="mt-1 text-xs text-stone-500">
            Its scheduled showtimes will appear here once the movie has been created.
          </p>
        </div>
      ) : !activeResult ? (
        <div role="status" aria-busy="true" className="space-y-3 px-5 py-8">
          <p className="sr-only">Loading movie showtimes</p>
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-8 animate-pulse bg-white/[0.03]" />
          ))}
        </div>
      ) : activeResult.error ? (
        <p role="alert" className="px-6 py-14 text-center text-sm text-red-200">
          {activeResult.error}
        </p>
      ) : showtimes.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="admin-data-table w-full min-w-[700px] text-left">
            <thead className="border-b border-white/[0.06] text-[9px] uppercase tracking-[0.16em] text-stone-500">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Time</th>
                <th scope="col" className="px-4 py-3">Theater</th>
                <th scope="col" className="px-4 py-3">Hall</th>
                <th scope="col" className="px-4 py-3">Format</th>
                <th scope="col" className="w-[36%] px-4 py-3">Sold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {showtimes.map((showtime) => (
                <tr key={showtime.id} className="hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-300">
                    {formatDate(showtime.date)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs font-medium tabular-nums text-stone-200">
                    {showtime.time}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-300">
                    {showtime.theater}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-400">
                    {showtime.hall}
                  </td>
                  <td className="px-4 py-3 text-xs text-stone-400">
                    {showtime.format}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div
                        role="img"
                        aria-label={`${showtime.soldPercent}% seats sold`}
                        className="h-1.5 min-w-20 flex-1 bg-white/[0.08]"
                      >
                        <div
                          className={`h-full ${soldBarColor(showtime.soldPercent)}`}
                          style={{ width: `${showtime.soldPercent}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-[10px] tabular-nums text-stone-400">
                        {showtime.soldPercent}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-6 py-14 text-center">
          <CalendarDays aria-hidden="true" className="mx-auto size-8 text-stone-600" />
          <p className="mt-3 text-sm text-stone-300">No upcoming showtimes</p>
          <p className="mt-1 text-xs text-stone-500">
            No scheduled showtimes for this movie were found in the next {daysToShow} days.
          </p>
        </div>
      )}
    </section>
  );
}

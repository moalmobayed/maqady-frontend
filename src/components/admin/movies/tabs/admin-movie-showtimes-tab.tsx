"use client";

import { clock12 } from "@/lib/clock";
import { CalendarDays } from "@/components/ui/icons";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useState } from "react";
import {
  DataTable,
  initialTableState,
  pageLocally,
  type TableQueryState,
} from "@/components/ui/data-table";
import { ApiError, http, toApiError } from "@/lib/http/client";
import { fetchAdminShowtimeDay } from "@/lib/admin/showtimes/schedule-client";
import type { AdminShowtimeItem } from "@/lib/admin/showtimes/types";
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

type MovieShowtimeRow = AdminMovieShowtime & { startsAt: string };

async function loadUpcomingShowtimes(
  movieId: number,
  signal: AbortSignal,
): Promise<MovieShowtimeRow[]> {
  let theaters: TheatersData["items"];
  try {
    const { data } = await http.get<TheatersData>("/api/theaters", { signal });
    theaters = data.items;
  } catch (error) {
    const apiError = toApiError(error);
    throw new ApiError(
      apiError.message.startsWith("Something went wrong") ? "Couldn't load the theater list." : apiError.message,
      apiError.status,
    );
  }
  const days = nextDates(cairoToday(), daysToShow);
  const schedules = await Promise.all(
    theaters.flatMap((theater) =>
      days.map((date) => fetchAdminShowtimeDay(theater.id, date, signal)),
    ),
  );
  return schedules
    .flatMap((schedule) =>
      schedule.items
        .filter(
          (item) =>
            item.movie.id === movieId &&
            item.status === "scheduled" &&
            !item.hasStarted &&
            !item.hasEnded,
        )
        .map((showtime) => mapShowtime(showtime, schedule.theater.name)),
    )
    .sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
}

function mapShowtime(
  showtime: AdminShowtimeItem,
  theaterName: string,
): MovieShowtimeRow {
  return {
    id: String(showtime.id),
    date: showtime.cinemaDate,
    time: clock12(showtime.startTime),
    theater: theaterName,
    hall: showtime.hall.name,
    format: showtime.hall.format,
    soldPercent: showtime.soldShare,
    startsAt: showtime.startsAt,
  };
}

const sortOptions = [
  { value: "startsAt", label: "Start time" },
  { value: "theater", label: "Theater" },
  { value: "hall", label: "Hall" },
  { value: "sold", label: "Seats sold" },
];

const columns: ColumnDef<MovieShowtimeRow>[] = [
  {
    id: "date",
    header: "Date",
    meta: { label: "Date", sortKey: "startsAt", className: "whitespace-nowrap" },
    cell: ({ row }) => <span className="text-xs text-stone-300">{formatDate(row.original.date)}</span>,
  },
  {
    id: "time",
    header: "Time",
    meta: { label: "Time", className: "whitespace-nowrap" },
    cell: ({ row }) => <span className="text-xs font-medium tabular-nums text-stone-200">{row.original.time}</span>,
  },
  {
    id: "theater",
    header: "Theater",
    meta: { label: "Theater", sortKey: "theater" },
    cell: ({ row }) => <span className="text-xs text-stone-300">{row.original.theater}</span>,
  },
  {
    id: "hall",
    header: "Hall",
    meta: { label: "Hall", sortKey: "hall" },
    cell: ({ row }) => <span className="text-xs text-stone-400">{row.original.hall}</span>,
  },
  {
    id: "format",
    header: "Format",
    meta: { label: "Format" },
    cell: ({ row }) => <span className="text-xs text-stone-400">{row.original.format}</span>,
  },
  {
    id: "sold",
    header: "Sold",
    meta: { label: "Sold", sortKey: "sold", className: "w-[36%] min-w-48" },
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div
          role="img"
          aria-label={`${row.original.soldPercent}% seats sold`}
          className="h-1.5 min-w-20 flex-1 bg-white/[0.08]"
        >
          <div
            className={`h-full ${soldBarColor(row.original.soldPercent)}`}
            style={{ width: `${row.original.soldPercent}%` }}
          />
        </div>
        <span className="w-9 text-right text-[10px] tabular-nums text-stone-400">
          {row.original.soldPercent}%
        </span>
      </div>
    ),
  },
];

function MovieShowtimesTable({ showtimes }: { showtimes: MovieShowtimeRow[] }) {
  const [state, setState] = useState<TableQueryState>(() =>
    initialTableState({ sort: "startsAt", order: "asc", pageSize: 10 }),
  );
  const page = pageLocally(showtimes, state, {
    sortBy: {
      startsAt: (row) => row.startsAt,
      theater: (row) => row.theater,
      hall: (row) => row.hall,
      sold: (row) => row.soldPercent,
    },
    filterBy: {
      theater: (row) => row.theater,
      format: (row) => row.format,
    },
  });
  const theaterOptions = [...new Set(showtimes.map((row) => row.theater))].sort().map((name) => ({ value: name, label: name }));
  const formatOptions = [...new Set(showtimes.map((row) => row.format))].sort().map((format) => ({ value: format, label: format }));

  return (
    <DataTable
      caption="Upcoming showtimes for this movie"
      storageKey="admin-movie-showtimes"
      columns={columns}
      rows={page.items}
      total={page.total}
      pageCount={page.totalPages}
      state={{ ...state, page: page.page }}
      onStateChange={(next) =>
        setState((current) =>
          next.pageSize === current.pageSize && next.sort === current.sort &&
          next.order === current.order && JSON.stringify(next.filters) === JSON.stringify(current.filters)
            ? next
            : { ...next, page: 1 },
        )
      }
      toolbar={{
        filters: [
          { id: "theater", label: "Theater", options: theaterOptions },
          { id: "format", label: "Format", options: formatOptions },
        ],
        sortOptions,
      }}
      getRowId={(row) => row.id}
      emptyMessage="No showtimes match these filters."
    />
  );
}

export function AdminMovieShowtimesTab({
  movie,
}: {
  movie: AdminMovieEditorState;
}) {
  const persistedMovieId = movie.id;
  const query = useQuery({
    queryKey: ["admin", "movies", "upcoming-showtimes", persistedMovieId],
    queryFn: ({ signal }) => loadUpcomingShowtimes(persistedMovieId as number, signal),
    enabled: persistedMovieId !== null,
  });
  const activeResult = query.isPending
    ? null
    : query.isError
      ? { error: query.error.message || "Couldn't load the movie's showtimes." }
      : { error: undefined };
  const showtimes = query.data ?? [];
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
        <div className="p-3 sm:p-4">
          <MovieShowtimesTable showtimes={showtimes} />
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

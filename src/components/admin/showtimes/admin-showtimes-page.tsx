"use client";

import { clock12 } from "@/lib/clock";
import { CalendarDays, Clock3, List, LoaderCircle, Rows3 } from "@/components/ui/icons";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useState } from "react";
import {
  DataTable,
  initialTableState,
  pageLocally,
  type TableQueryState,
} from "@/components/ui/data-table";
import { ADMIN_SHOWTIME_SCHEDULE_KEY, fetchAdminShowtimeDay } from "@/lib/admin/showtimes/schedule-client";
import type { AdminShowtimeItem, AdminShowtimesPage } from "@/lib/admin/showtimes/types";
import type { AdminShowtime } from "@/lib/admin/showtimes/demo-data";
import { formatDemoDate, minutesAfterMidnight } from "@/lib/admin/showtimes/demo-data";
import { AdminShowtimeDetailDrawer } from "./admin-showtime-detail-drawer";

/** The schedule shown; the page has no theater picker yet. */
const THEATER_ID = 1;
const timelineStart = 12 * 60;
const timelineMinutes = 14 * 60;
const timelineLabels = ["12:00", "14:00", "16:00", "18:00", "20:00", "22:00", "00:00", "02:00"];

function cairoDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function timelinePosition(time: string) {
  let minute = minutesAfterMidnight(time);
  if (minute < timelineStart) minute += 24 * 60;
  return ((minute - timelineStart) / timelineMinutes) * 100;
}

function timelineWidth(start: string, end: string) {
  const startPosition = timelinePosition(start);
  let endPosition = timelinePosition(end);
  if (endPosition < startPosition) endPosition += 100;
  return Math.max(2, endPosition - startPosition);
}

function toAdminShowtime(item: AdminShowtimeItem): AdminShowtime {
  return {
    id: String(item.id),
    movieId: String(item.movie.id),
    movie: item.movie.title,
    runtimeMinutes: item.movie.runtimeMinutes,
    hallId: item.hall.id,
    hall: item.hall.name,
    startsAt: item.startTime,
    endsAt: item.endsAt.slice(11, 16),
    soldPercent: item.soldShare,
    seatCapacity: item.seatCapacity,
    seatsSold: item.seatsSold,
    status: item.status,
  };
}

function ShowtimeTimeline({
  data,
  onSelectShowtime,
}: {
  data: AdminShowtimesPage;
  onSelectShowtime: (showtime: AdminShowtime) => void;
}) {
  return (
    <section aria-label="Showtime timeline" className="overflow-hidden border border-white/[0.08] bg-[#151311]">
      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[116px_minmax(0,1fr)] border-b border-white/[0.07]">
            <div className="border-r border-white/[0.07]" />
            <div className="grid grid-cols-7">
              {timelineLabels.map((label, index) => (
                <span key={`${label}-${index}`} className="py-3 text-center font-mono text-[10px] text-stone-400">
                  {label}
                </span>
              ))}
            </div>
          </div>
          {data.halls.map((hall) => (
            <div key={hall.id} className="grid min-h-[67px] grid-cols-[116px_minmax(0,1fr)] border-b border-white/[0.05] last:border-b-0">
              <div className="flex flex-col justify-center border-r border-white/[0.07] px-3">
                <span className="text-xs font-semibold uppercase text-stone-200">{hall.name}</span>
                <span className="mt-1 text-[10px] text-stone-500">{hall.seatCount} seats</span>
              </div>
              <div
                className="relative my-1.5"
                style={{ backgroundImage: "repeating-linear-gradient(to right, transparent 0, transparent calc(14.285% - 1px), rgb(255 255 255 / 0.045) calc(14.285% - 1px), rgb(255 255 255 / 0.045) 14.285%)" }}
              >
                {data.items.filter((item) => item.hall.id === hall.id).map((item) => {
                  const showtime = toAdminShowtime(item);
                  const left = timelinePosition(showtime.startsAt);
                  const width = timelineWidth(showtime.startsAt, showtime.endsAt);
                  const cleaningWidth = (20 / timelineMinutes) * 100;
                  return (
                    <div key={item.id} className="absolute top-2 flex h-[48px] min-w-0" style={{ left: `${left}%`, width: `${width + cleaningWidth}%` }}>
                      <button type="button" onClick={() => onSelectShowtime(showtime)} className="min-w-0 flex-1 overflow-hidden border border-white/[0.08] bg-[#292522] px-2 py-1.5 text-left hover:border-orange-400/40 hover:bg-[#302820]" style={{ width: `${(width / (width + cleaningWidth)) * 100}%` }} aria-label={`View ${showtime.movie} showtime details, ${clock12(showtime.startsAt)} to ${clock12(showtime.endsAt)}`}>
                        <span className="block truncate text-[10px] font-semibold text-stone-100">{showtime.movie}</span>
                        <p className="mt-0.5 truncate font-mono text-[9px] text-stone-400">{clock12(showtime.startsAt)}–{clock12(showtime.endsAt)}</p>
                        <span className="mt-1 block h-0.5 bg-white/10"><span className="block h-full bg-[#f2601e]" style={{ width: `${showtime.soldPercent}%` }} /></span>
                      </button>
                      <span aria-label="Cleaning interval" className="w-[8px] shrink-0 border-y border-r border-amber-500/15" style={{ backgroundImage: "repeating-linear-gradient(135deg, rgb(251 191 36 / 0.25) 0, rgb(251 191 36 / 0.25) 2px, transparent 2px, transparent 5px)" }} />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const showtimeSortOptions = [
  { value: "startsAt", label: "Start time" },
  { value: "movie", label: "Movie" },
  { value: "hall", label: "Hall" },
  { value: "sold", label: "Seats sold" },
  { value: "status", label: "Status" },
];

function showtimeColumns(onSelectShowtime: (showtime: AdminShowtime) => void): ColumnDef<AdminShowtimeItem>[] {
  return [
    {
      id: "time",
      header: "Time",
      meta: { label: "Time", sortKey: "startsAt", className: "whitespace-nowrap" },
      cell: ({ row }) => {
        const showtime = toAdminShowtime(row.original);
        return <span className="font-mono text-xs text-stone-200">{clock12(showtime.startsAt)}–{clock12(showtime.endsAt)}</span>;
      },
    },
    {
      id: "movie",
      header: "Movie",
      meta: { label: "Movie", sortKey: "movie", alwaysVisible: true, className: "min-w-[200px]" },
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => onSelectShowtime(toAdminShowtime(row.original))}
          className="text-left text-xs font-medium text-stone-100 hover:text-orange-200"
        >
          {row.original.movie.title}
        </button>
      ),
    },
    {
      id: "hall",
      header: "Hall",
      meta: { label: "Hall", sortKey: "hall", className: "whitespace-nowrap" },
      cell: ({ row }) => <span className="text-xs text-stone-300">{row.original.hall.name} · {row.original.hall.format}</span>,
    },
    {
      id: "sold",
      header: "Sold",
      meta: { label: "Sold", sortKey: "sold", className: "min-w-[150px]" },
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-xs text-stone-300">
          <span className="h-1.5 flex-1 bg-white/10"><span className="block h-full bg-[#f2601e]" style={{ width: `${row.original.soldShare}%` }} /></span>
          <span className="w-12 text-right tabular-nums">{row.original.seatsSold}/{row.original.seatCapacity}</span>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      meta: { label: "Status", sortKey: "status" },
      cell: ({ row }) => (
        <span className="inline-flex border border-emerald-500/20 bg-emerald-500/[0.08] px-2 py-1 text-[10px] text-emerald-200">{row.original.status}</span>
      ),
    },
    {
      id: "reference",
      header: "Reference",
      meta: { label: "Reference" },
      cell: ({ row }) => <span className="font-mono text-[10px] text-stone-500">#{row.original.id}</span>,
    },
  ];
}

function ShowtimeTable({ data, onSelectShowtime }: { data: AdminShowtimesPage; onSelectShowtime: (showtime: AdminShowtime) => void }) {
  const [state, setState] = useState<TableQueryState>(() => initialTableState({ sort: "startsAt", order: "asc" }));
  const page = pageLocally(data.items, state, {
    sortBy: {
      startsAt: (item) => item.startsAt,
      movie: (item) => item.movie.title,
      hall: (item) => item.hall.name,
      sold: (item) => item.soldShare,
      status: (item) => item.status,
    },
    filterBy: {
      hallId: (item) => String(item.hall.id),
      status: (item) => item.status,
    },
    searchText: (item) => `${item.movie.title} ${item.hall.name} #${item.id}`,
  });
  const statuses = [...new Set(data.items.map((item) => item.status))].sort();

  return (
    <DataTable
      caption="Showtimes for the selected date"
      storageKey="admin-showtimes"
      columns={showtimeColumns(onSelectShowtime)}
      rows={page.items}
      total={page.total}
      pageCount={page.totalPages}
      state={{ ...state, page: page.page }}
      onStateChange={(next) =>
        setState((current) =>
          next.pageSize === current.pageSize && next.sort === current.sort &&
          next.order === current.order && next.q === current.q &&
          JSON.stringify(next.filters) === JSON.stringify(current.filters)
            ? next
            : { ...next, page: 1 },
        )
      }
      toolbar={{
        search: { placeholder: "Search movie, hall or reference" },
        filters: [
          { id: "hallId", label: "Hall", options: data.halls.map((hall) => ({ value: String(hall.id), label: hall.name })) },
          { id: "status", label: "Status", options: statuses.map((status) => ({ value: status, label: status })) },
        ],
        sortOptions: showtimeSortOptions,
      }}
      getRowId={(item) => String(item.id)}
      emptyMessage="No showtimes match these filters."
    />
  );
}

export function AdminShowtimesPage() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(cairoDate);
  const [view, setView] = useState<"timeline" | "list">("timeline");
  const [selectedShowtime, setSelectedShowtime] = useState<AdminShowtime | null>(null);
  const schedule = useQuery({
    queryKey: [...ADMIN_SHOWTIME_SCHEDULE_KEY, THEATER_ID, selectedDate],
    queryFn: ({ signal }) => fetchAdminShowtimeDay(THEATER_ID, selectedDate, signal),
    placeholderData: keepPreviousData,
  });
  const data = schedule.data ?? null;
  const loading = schedule.isPending || (schedule.isPlaceholderData && schedule.isFetching);
  const error = schedule.isError ? schedule.error.message : null;

  function selectDate(date: string) {
    setSelectedShowtime(null);
    setSelectedDate(date);
  }

  function closeShowtime() {
    setSelectedShowtime(null);
    void queryClient.invalidateQueries({ queryKey: ADMIN_SHOWTIME_SCHEDULE_KEY });
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">{data?.theater.name ?? "Maqady"} · {formatDemoDate(selectedDate, { weekday: "short", day: "2-digit", month: "short" })}</p>
          <h1 className="font-admin-display mt-1 text-5xl font-bold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">Showtimes</h1>
          <p className="mt-2 text-xs text-stone-400">{data ? `${data.total} showtimes · ${data.halls.length} halls` : "Loading schedule"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Schedule view" className="flex border border-white/[0.1] bg-[#151311] p-0.5">
            <button type="button" aria-pressed={view === "timeline"} onClick={() => setView("timeline")} className={`inline-flex min-h-9 items-center gap-2 px-3 text-xs ${view === "timeline" ? "bg-stone-100 font-semibold text-stone-900" : "text-stone-300 hover:bg-white/[0.05]"}`}><Rows3 aria-hidden="true" className="size-3.5" />Timeline</button>
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={`inline-flex min-h-9 items-center gap-2 px-3 text-xs ${view === "list" ? "bg-stone-100 font-semibold text-stone-900" : "text-stone-300 hover:bg-white/[0.05]"}`}><List aria-hidden="true" className="size-3.5" />List</button>
          </div>
          <Link href="/admin/showtimes/new" className="inline-flex min-h-10 items-center gap-2 border border-[#f2601e] bg-[#f2601e] px-4 text-sm font-bold text-[#0d0b0a] hover:bg-[#ff7a3d]"><CalendarDays aria-hidden="true" className="size-4" />New showtime</Link>
        </div>
      </header>

      {data?.days.length ? (
        <nav aria-label="Schedule date" className="grid min-w-[700px] grid-cols-7 border border-white/[0.08] bg-[#151311] overflow-x-auto">
          {data.days.map((day) => (
            <button type="button" key={day.cinemaDate} aria-pressed={selectedDate === day.cinemaDate} onClick={() => selectDate(day.cinemaDate)} className={`flex min-h-[58px] flex-col items-center justify-center border-b-2 px-2 text-center transition ${selectedDate === day.cinemaDate ? "border-orange-500 bg-orange-500/[0.07] text-orange-200" : "border-transparent text-stone-300 hover:bg-white/[0.04] hover:text-white"}`}>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em]">{formatDemoDate(day.cinemaDate, { weekday: "short", day: "2-digit" })}</span>
              <span className="mt-1 text-[10px] text-stone-400">{day.showtimeCount} shows</span>
            </button>
          ))}
        </nav>
      ) : null}

      <p className="inline-flex items-center gap-2 text-[10px] text-stone-500"><Clock3 aria-hidden="true" className="size-3.5" />Times shown in Cairo local time</p>

      {loading ? <div className="flex min-h-48 items-center justify-center border border-white/[0.08] text-xs text-stone-400"><LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" />Loading showtimes...</div> :
        error ? (
          <div role="alert" className="border border-red-500/25 bg-red-500/[0.06] px-4 py-8 text-center text-sm text-red-200">
            <p>{error}</p>
            <button type="button" onClick={() => void schedule.refetch()} className="mt-3 inline-flex min-h-9 items-center border border-red-300/30 px-3 text-xs hover:bg-red-400/10">Try again</button>
          </div>
        ) :
        data ? (data.items.length ? (
          view === "timeline" ? <ShowtimeTimeline data={data} onSelectShowtime={setSelectedShowtime} /> : <ShowtimeTable key={selectedDate} data={data} onSelectShowtime={setSelectedShowtime} />
        ) : <p className="border border-white/[0.08] px-5 py-12 text-center text-sm text-stone-400">No showtimes are scheduled for this date.</p>) : null}

      <AdminShowtimeDetailDrawer showtime={selectedShowtime} date={selectedDate} theater={data?.theater.name ?? "Maqady"} onClose={closeShowtime} />
    </div>
  );
}

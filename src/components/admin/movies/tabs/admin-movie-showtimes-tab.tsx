"use client";

import { CalendarDays, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import type {
  AdminMovieEditorState,
  AdminMovieShowtime,
} from "@/lib/admin/movies/types";
import {
  AdminMovieField,
  AdminMovieSectionHeading,
  adminMovieInputClassName,
} from "../admin-movie-form-controls";

const theaterOptions = [
  { theater: "Zamalek", halls: ["Hall 1", "Hall 2", "Hall 3"] },
  { theater: "Maadi", halls: ["Hall 1", "Hall 2"] },
  { theater: "New Cairo", halls: ["Hall 1", "Hall 2", "Hall 4"] },
  { theater: "Heliopolis", halls: ["Hall 1", "Hall 3"] },
];

function soldBarColor(percent: number) {
  if (percent >= 85) return "bg-orange-500";
  if (percent < 30) return "bg-rose-400";
  return "bg-stone-400";
}

function formatDate(value: string) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(date);
}

function todayDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function AdminMovieShowtimesTab({
  movie,
  onChange,
}: {
  movie: AdminMovieEditorState;
  onChange: (movie: AdminMovieEditorState) => void;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [theater, setTheater] = useState(theaterOptions[0].theater);
  const [hall, setHall] = useState(theaterOptions[0].halls[0]);
  const [format, setFormat] = useState("2D");
  const showToast = useToast();
  const minimumDate = todayDateValue();
  const activeTheater =
    theaterOptions.find((option) => option.theater === theater) ??
    theaterOptions[0];
  const showtimeCount = movie.showtimeCount ?? movie.showtimes.length;

  function scheduleShowtime(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newShowtime: AdminMovieShowtime = {
      id: `local-showtime-${Date.now()}`,
      date: formatDate(date),
      time,
      theater,
      hall,
      format,
      soldPercent: 0,
    };
    onChange({
      ...movie,
      showtimes: [...movie.showtimes, newShowtime],
      showtimeCount: showtimeCount + 1,
    });
    setDialogOpen(false);
    setDate("");
    setTime("");
    showToast({
      title: "Prototype preview updated",
      message: "This showtime exists in the current view only; nothing was saved.",
      variant: "info",
    });
  }

  return (
    <section className="border border-white/[0.08] bg-[#151311]">
      <div className="flex flex-col gap-3 border-b border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <AdminMovieSectionHeading
            title="Upcoming showtimes"
            aside={
              <span className="text-[10px] text-stone-500">
                {showtimeCount}
              </span>
            }
          />
          <p className="text-xs text-stone-400">
            {movie.dataAvailability === "catalog-only" &&
            movie.showtimeCount === null
              ? "Showtime totals are not included in the catalog response. Any rows added here are local previews."
              : `${showtimeCount} upcoming showtime${showtimeCount === 1 ? "" : "s"} in this preview.`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex min-h-9 items-center justify-center gap-2 bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-accent"
        >
          <CalendarDays aria-hidden="true" className="size-3.5" />
          Schedule showtimes
        </button>
      </div>

      {movie.showtimes.length > 0 ? (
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
              {movie.showtimes.map((showtime) => (
                <tr key={showtime.id} className="hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-stone-300">
                    {showtime.date}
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
          <CalendarDays
            aria-hidden="true"
            className="mx-auto size-8 text-stone-600"
          />
          <p className="mt-3 text-sm text-stone-300">No showtimes scheduled</p>
          <p className="mt-1 text-xs text-stone-500">
            Schedule a showtime to preview it here.
          </p>
        </div>
      )}

      <Modal
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Schedule showtime"
        description="Preview a showtime for this movie. It will not be saved to the service."
      >
        <form onSubmit={scheduleShowtime} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminMovieField label="Date">
              <input
                type="date"
                required
                min={minimumDate}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className={adminMovieInputClassName}
              />
            </AdminMovieField>
            <AdminMovieField label="Time">
              <input
                type="time"
                required
                value={time}
                onChange={(event) => setTime(event.target.value)}
                className={adminMovieInputClassName}
              />
            </AdminMovieField>
          </div>
          <AdminMovieField label="Theater">
            <select
              value={theater}
              onChange={(event) => {
                const nextTheater =
                  theaterOptions.find(
                    (option) => option.theater === event.target.value,
                  ) ?? theaterOptions[0];
                setTheater(nextTheater.theater);
                setHall(nextTheater.halls[0]);
              }}
              className={adminMovieInputClassName}
            >
              {theaterOptions.map((option) => (
                <option key={option.theater} value={option.theater}>
                  {option.theater}
                </option>
              ))}
            </select>
          </AdminMovieField>
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminMovieField label="Hall">
              <select
                value={hall}
                onChange={(event) => setHall(event.target.value)}
                className={adminMovieInputClassName}
              >
                {activeTheater.halls.map((hallOption) => (
                  <option key={hallOption} value={hallOption}>
                    {hallOption}
                  </option>
                ))}
              </select>
            </AdminMovieField>
            <AdminMovieField label="Format">
              <select
                value={format}
                onChange={(event) => setFormat(event.target.value)}
                className={adminMovieInputClassName}
              >
                {["2D", "3D", "IMAX", "4DX"].map((formatOption) => (
                  <option key={formatOption} value={formatOption}>
                    {formatOption}
                  </option>
                ))}
              </select>
            </AdminMovieField>
          </div>
          <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => setDialogOpen(false)}
              className="min-h-9 border border-white/[0.13] px-3 text-xs text-stone-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-9 items-center gap-2 bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-accent"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              Add to preview
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}

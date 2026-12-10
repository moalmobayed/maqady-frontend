"use client";

import { Film, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import {
  demoHalls,
  formatDemoDate,
  type AdminShowtime,
} from "@/lib/admin/showtimes/demo-data";

function ShowtimeMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/[0.08] bg-[#1d1916] p-3">
      <dt className="text-[9px] font-medium uppercase tracking-[0.12em] text-stone-400">
        {label}
      </dt>
      <dd className="mt-1 font-admin-display text-xl font-semibold text-stone-100">
        {value}
      </dd>
    </div>
  );
}

export function AdminShowtimeDetailDrawer({
  showtime,
  date,
  theater,
  onClose,
}: {
  showtime: AdminShowtime | null;
  date: string;
  theater: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const hall = showtime
    ? demoHalls.find((item) => item.id === showtime.hallId)
    : undefined;
  const seatsSold =
    hall && showtime
      ? Math.round((hall.capacity * showtime.soldPercent) / 100)
      : 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (showtime && !dialog.open) {
      dialog.showModal();
    } else if (!showtime && dialog.open) {
      dialog.close();
    }
  }, [showtime]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh w-full max-h-none max-w-none border-y-0 border-r-0 border-l border-white/[0.12] bg-[#171412] p-0 text-stone-100 shadow-2xl backdrop:bg-black/65 sm:w-[380px]"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {showtime && (
        <div className="flex h-full flex-col overflow-y-auto">
          <header className="flex items-start justify-between gap-4 border-b border-white/[0.08] p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center border border-white/[0.08] bg-[#211b17] text-orange-300"
              >
                <Film className="size-5" />
              </div>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-admin-display text-2xl font-semibold uppercase leading-tight tracking-wide text-stone-100"
                >
                  {showtime.movie}
                </h2>
                <p className="mt-1 text-[10px] leading-4 text-stone-400">
                  Maqady {theater} · {showtime.hall} ·{" "}
                  {formatDemoDate(date, {
                    weekday: "short",
                    day: "2-digit",
                    month: "short",
                  })}
                  {" · "}
                  {showtime.startsAt}–{showtime.endsAt}
                </p>
              </div>
            </div>
            <button
              type="button"
              autoFocus
              aria-label="Close showtime details"
              onClick={onClose}
              className="inline-flex size-9 shrink-0 items-center justify-center border border-white/[0.14] text-stone-300 hover:border-white/30 hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </header>

          <div className="space-y-5 p-5">
            <dl className="grid grid-cols-2 gap-2">
              <ShowtimeMetric
                label="Seats sold"
                value={`${seatsSold} / ${hall?.capacity ?? 0}`}
              />
              <ShowtimeMetric
                label="Occupancy"
                value={`${showtime.soldPercent}%`}
              />
              <ShowtimeMetric label="Revenue" value="—" />
              <ShowtimeMetric label="Unpaid reservations" value="—" />
            </dl>

            <div className="border border-white/[0.08] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-300">
                Showtime
              </p>
              <p className="mt-2 text-sm text-stone-100">
                {showtime.startsAt}–{showtime.endsAt}
              </p>
              <p className="mt-1 text-xs text-stone-400">
                {hall?.name ?? showtime.hall} · {hall?.capacity ?? 0} seats ·{" "}
                {showtime.runtimeMinutes} min runtime · 20 min cleaning
              </p>
            </div>

            <p className="border-l-2 border-amber-400/50 pl-3 text-[11px] leading-5 text-stone-400">
              Preview data only. Revenue, reservations, and showtime actions
              are not connected.
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}

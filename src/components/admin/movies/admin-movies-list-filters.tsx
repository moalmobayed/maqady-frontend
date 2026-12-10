"use client";

import { adminMovieStatusOptions } from "@/lib/admin/movies/queries";
import type { AdminMovieStatusFilter } from "@/lib/admin/movies/types";

/** The status tabs above the movies table, each with its catalog count. */
export function AdminMoviesListFilters({
  activeStatus,
  counts,
  onStatusChange,
}: {
  activeStatus: AdminMovieStatusFilter;
  counts: Record<AdminMovieStatusFilter, number> | null;
  onStatusChange: (status: AdminMovieStatusFilter) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Filter movies by status"
      className="flex w-fit max-w-full min-w-0 overflow-x-auto border border-white/[0.08] bg-[#151311] p-1"
    >
      {adminMovieStatusOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={activeStatus === option.value}
          onClick={() => onStatusChange(option.value)}
          className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 px-3 text-xs font-medium transition ${
            activeStatus === option.value
              ? "bg-stone-100 text-[#17120f]"
              : "text-stone-300 hover:text-white"
          }`}
        >
          {option.label}
          <span
            className={`text-[10px] ${
              activeStatus === option.value ? "text-stone-600" : "text-stone-500"
            }`}
          >
            {counts ? counts[option.value] : "—"}
          </span>
        </button>
      ))}
    </div>
  );
}

"use client";

import { Search } from "@/components/ui/icons";
import {
  adminMovieStatusOptions,
} from "@/lib/admin/movies/queries";
import type { AdminMovieStatusFilter } from "@/lib/admin/movies/types";

export function AdminMoviesListFilters({
  query,
  activeStatus,
  counts,
  onQueryChange,
  onStatusChange,
}: {
  query: string;
  activeStatus: AdminMovieStatusFilter;
  counts: Record<AdminMovieStatusFilter, number>;
  onQueryChange: (query: string) => void;
  onStatusChange: (status: AdminMovieStatusFilter) => void;
}) {
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <label className="flex h-10 w-full items-center gap-2 border border-white/[0.12] bg-[#151311] px-3 text-stone-400 xl:max-w-sm">
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="sr-only">Search title or genre</span>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search title or genre"
          className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
        />
      </label>

      <div
        aria-label="Filter movies by status"
        className="flex min-w-0 overflow-x-auto border border-white/[0.08] bg-[#151311] p-1"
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
                activeStatus === option.value
                  ? "text-stone-600"
                  : "text-stone-500"
              }`}
            >
              {counts[option.value]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

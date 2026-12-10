"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  Clapperboard,
  Film,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Users,
} from "@/components/ui/icons";
import Link from "next/link";
import {
  DataTable,
  type DataTableToolbar,
  type TableQueryState,
} from "@/components/ui/data-table";
import type { AdminMovieListItem } from "@/lib/admin/movies/types";
import { AdminMovieArtwork, AdminMovieStatusBadge } from "./admin-movie-shared";

function formatReleaseDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

function movieColumns({
  movies,
  selectedIds,
  onToggleVisibleSelection,
  onToggleMovieSelection,
  onDelete,
}: {
  movies: readonly AdminMovieListItem[];
  selectedIds: string[];
  onToggleVisibleSelection: () => void;
  onToggleMovieSelection: (id: string) => void;
  onDelete: (ids: string[]) => void;
}): ColumnDef<AdminMovieListItem>[] {
  const allVisibleSelected =
    movies.length > 0 && movies.every((movie) => selectedIds.includes(movie.id));

  return [
    {
      id: "select",
      meta: { label: "Select", alwaysVisible: true, className: "w-10" },
      header: () => (
        <input
          type="checkbox"
          aria-label="Select all movies on this page"
          checked={allVisibleSelected}
          onChange={onToggleVisibleSelection}
          className="size-3.5 accent-orange-500"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          aria-label={`Select ${row.original.title}`}
          checked={selectedIds.includes(row.original.id)}
          onChange={() => onToggleMovieSelection(row.original.id)}
          className="size-3.5 accent-orange-500"
        />
      ),
    },
    {
      id: "title",
      header: "Title",
      meta: { label: "Title", sortKey: "title", alwaysVisible: true, className: "min-w-64" },
      cell: ({ row }) => {
        const movie = row.original;
        return (
          <Link
            href={`/admin/movies/${encodeURIComponent(movie.publicSlug)}`}
            className="group flex min-w-0 items-center gap-3"
          >
            <AdminMovieArtwork
              image={movie.poster}
              title={movie.title}
              className="h-12 w-8 border border-white/10"
            />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-stone-100 group-hover:text-orange-200">
                {movie.title}
              </span>
              <span className="mt-0.5 block text-[10px] text-stone-500">
                {movie.ageRating} · {movie.runtimeMinutes}m
              </span>
            </span>
          </Link>
        );
      },
    },
    {
      id: "genres",
      header: "Genres",
      meta: { label: "Genres", className: "min-w-40 max-w-60 whitespace-normal" },
      cell: ({ row }) => (
        <span className="line-clamp-2 text-xs text-stone-400">
          {row.original.genres.map((genre) => genre.name).join(", ") || "—"}
        </span>
      ),
    },
    {
      id: "releaseDate",
      header: "Release",
      meta: { label: "Release", sortKey: "releaseDate", className: "min-w-28 whitespace-nowrap" },
      cell: ({ row }) => (
        <span className="text-xs text-stone-300">{formatReleaseDate(row.original.releaseDate)}</span>
      ),
    },
    {
      id: "status",
      header: "Status",
      meta: { label: "Status", sortKey: "status", className: "min-w-32" },
      cell: ({ row }) => <AdminMovieStatusBadge status={row.original.status} />,
    },
    {
      id: "shows",
      header: "Shows",
      meta: { label: "Shows", className: "text-center" },
      cell: ({ row }) => (
        <span
          title="Scheduled showtimes that haven't started yet"
          className={`text-xs tabular-nums ${row.original.showtimeCount ? "text-stone-200" : "text-stone-500"}`}
        >
          {row.original.showtimeCount ?? "—"}
        </span>
      ),
    },
    {
      id: "media",
      header: "Media",
      meta: { label: "Media", className: "text-center" },
      cell: ({ row }) => (
        <span className="flex items-center justify-center gap-2 text-[11px] text-stone-400">
          <span className="inline-flex items-center gap-1" title={`${row.original.photoCount} photos`}>
            <ImageIcon aria-hidden="true" className="size-3" />
            {row.original.photoCount}
          </span>
          <span className="inline-flex items-center gap-1" title={`${row.original.videoCount} videos`}>
            <Film aria-hidden="true" className="size-3" />
            {row.original.videoCount}
          </span>
        </span>
      ),
    },
    {
      id: "cast",
      header: "Cast",
      meta: { label: "Cast", className: "text-center" },
      cell: ({ row }) => (
        <span
          title={`${row.original.creditCount} cast and crew credits`}
          className="inline-flex items-center justify-center gap-1 text-xs text-stone-400"
        >
          <Users aria-hidden="true" className="size-3" />
          {row.original.creditCount}
        </span>
      ),
    },
    {
      id: "revenue30d",
      header: "Revenue 30d",
      meta: { label: "Revenue 30d", className: "min-w-28 whitespace-nowrap text-right" },
      cell: ({ row }) => (
        <span
          title="Bookings confirmed in the last 30 days, not refunded"
          className={`font-mono text-xs tabular-nums ${row.original.revenue30d ? "text-stone-200" : "text-stone-500"}`}
        >
          {row.original.revenue30d
            ? `EGP ${Math.round(row.original.revenue30d / 100).toLocaleString("en-US")}`
            : "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-right">Actions</span>,
      meta: { label: "Actions", alwaysVisible: true },
      cell: ({ row }) => {
        const movie = row.original;
        return (
          <div className="flex justify-end gap-1">
            <Link
              href={`/admin/movies/${encodeURIComponent(movie.publicSlug)}`}
              aria-label={`Edit ${movie.title}`}
              className="inline-flex size-8 items-center justify-center border border-white/[0.12] text-stone-300 hover:border-orange-400/50 hover:text-white"
            >
              <Pencil aria-hidden="true" className="size-3.5" />
            </Link>
            <button
              type="button"
              aria-label={`Delete ${movie.title}`}
              title="Delete movie"
              onClick={() => onDelete([movie.id])}
              className="inline-flex size-8 items-center justify-center border border-white/[0.12] text-stone-400 hover:border-red-400/40 hover:text-red-300"
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        );
      },
    },
  ];
}

export function AdminMoviesListTable({
  movies,
  total,
  pageCount,
  state,
  onStateChange,
  toolbar,
  isLoading,
  isFetching,
  error,
  onRetry,
  selectedIds,
  onToggleVisibleSelection,
  onToggleMovieSelection,
  onDelete,
  onClearFilters,
}: {
  movies: readonly AdminMovieListItem[];
  total: number;
  pageCount: number;
  state: TableQueryState;
  onStateChange: (next: TableQueryState) => void;
  toolbar: DataTableToolbar;
  isLoading: boolean;
  isFetching: boolean;
  error: { message: string } | null;
  onRetry: () => void;
  selectedIds: string[];
  onToggleVisibleSelection: () => void;
  onToggleMovieSelection: (id: string) => void;
  onDelete: (ids: string[]) => void;
  onClearFilters: () => void;
}) {
  return (
    <DataTable
      caption="Movies catalog"
      storageKey="admin-movies"
      columns={movieColumns({
        movies,
        selectedIds,
        onToggleVisibleSelection,
        onToggleMovieSelection,
        onDelete,
      })}
      rows={movies}
      total={total}
      pageCount={pageCount}
      state={state}
      onStateChange={onStateChange}
      toolbar={toolbar}
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      onRetry={onRetry}
      getRowId={(movie) => movie.id}
      emptyMessage={
        <span className="block">
          <Clapperboard aria-hidden="true" className="mx-auto size-8 text-stone-600" />
          <span className="mt-3 block text-sm font-medium text-stone-200">No movies found</span>
          <span className="mt-1 block text-xs text-stone-500">Try a different status or search term.</span>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 text-xs font-semibold text-orange-300 hover:text-orange-200"
          >
            Clear filters
          </button>
        </span>
      }
    />
  );
}

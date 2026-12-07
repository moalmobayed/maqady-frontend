"use client";

import {
  Clapperboard,
  Film,
  Image as ImageIcon,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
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

export function AdminMoviesListTable({
  movies,
  selectedIds,
  hasNextPage,
  onToggleVisibleSelection,
  onToggleMovieSelection,
  onArchive,
  onClearFilters,
}: {
  movies: AdminMovieListItem[];
  selectedIds: string[];
  hasNextPage: boolean;
  onToggleVisibleSelection: () => void;
  onToggleMovieSelection: (id: string) => void;
  onArchive: (ids: string[]) => void;
  onClearFilters: () => void;
}) {
  const allVisibleSelected =
    movies.length > 0 &&
    movies.every((movie) => selectedIds.includes(movie.id));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead className="border-b border-white/[0.07] bg-white/[0.025]">
          <tr className="text-[9px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            <th scope="col" className="w-10 px-3 py-3">
              <input
                type="checkbox"
                aria-label="Select all visible movies"
                checked={allVisibleSelected}
                onChange={onToggleVisibleSelection}
                className="size-3.5 accent-orange-500"
              />
            </th>
            <th scope="col" className="min-w-64 px-3 py-3">Title</th>
            <th scope="col" className="min-w-40 px-3 py-3">Genres</th>
            <th scope="col" className="min-w-28 px-3 py-3">Release</th>
            <th scope="col" className="min-w-32 px-3 py-3">Status</th>
            <th scope="col" className="px-3 py-3 text-center">Shows</th>
            <th scope="col" className="px-3 py-3 text-center">Media</th>
            <th scope="col" className="px-3 py-3 text-center">Cast</th>
            <th scope="col" className="min-w-28 px-3 py-3 text-right">
              Revenue 30d
            </th>
            <th scope="col" className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.055]">
          {movies.map((movie) => (
            <tr
              key={movie.id}
              className="group transition-colors hover:bg-white/[0.025]"
            >
              <td className="px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label={`Select ${movie.title}`}
                  checked={selectedIds.includes(movie.id)}
                  onChange={() => onToggleMovieSelection(movie.id)}
                  className="size-3.5 accent-orange-500"
                />
              </td>
              <td className="px-3 py-2.5">
                <Link
                  href={`/admin/movies/${encodeURIComponent(movie.publicSlug)}`}
                  className="flex min-w-0 items-center gap-3"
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
              </td>
              <td className="px-3 py-2.5 text-xs text-stone-400">
                <span className="line-clamp-2">
                  {movie.genres.map((genre) => genre.name).join(", ") || "—"}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-2.5 text-xs text-stone-300">
                {formatReleaseDate(movie.releaseDate)}
              </td>
              <td className="px-3 py-2.5">
                <AdminMovieStatusBadge status={movie.status} />
              </td>
              <td
                title="Showtime totals are not included in the catalog response."
                className="px-3 py-2.5 text-center text-xs tabular-nums text-stone-500"
              >
                {movie.showtimeCount ?? "—"}
              </td>
              <td className="px-3 py-2.5">
                <span className="flex items-center justify-center gap-2 text-[11px] text-stone-400">
                  <span
                    className="inline-flex items-center gap-1"
                    title={`${movie.photoCount} photos`}
                  >
                    <ImageIcon aria-hidden="true" className="size-3" />
                    {movie.photoCount}
                  </span>
                  <span
                    className="inline-flex items-center gap-1"
                    title={`${movie.videoCount} videos`}
                  >
                    <Film aria-hidden="true" className="size-3" />
                    {movie.videoCount}
                  </span>
                </span>
              </td>
              <td className="px-3 py-2.5">
                <span
                  title="Cast and crew names are not included in the catalog response."
                  className="inline-flex items-center justify-center gap-1 text-xs text-stone-400"
                >
                  <Users aria-hidden="true" className="size-3" />
                  {movie.creditCount}
                </span>
              </td>
              <td
                title="Revenue totals are not included in the catalog response."
                className="whitespace-nowrap px-3 py-2.5 text-right text-xs tabular-nums text-stone-500"
              >
                —
              </td>
              <td className="px-3 py-2.5">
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
                    title={
                      movie.status === "archived"
                        ? "Already archived"
                        : "Delete movie"
                    }
                    disabled={movie.status === "archived"}
                    onClick={() => onArchive([movie.id])}
                    className="inline-flex size-8 items-center justify-center border border-white/[0.12] text-stone-400 hover:border-red-400/40 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {movies.length === 0 && (
            <tr>
              <td colSpan={10} className="px-6 py-16 text-center">
                <Clapperboard
                  aria-hidden="true"
                  className="mx-auto size-8 text-stone-600"
                />
                <p className="mt-3 text-sm font-medium text-stone-200">
                  No movies found in loaded pages
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  {hasNextPage
                    ? "Load more catalog pages or try a different status or search term."
                    : "Try a different status or search term."}
                </p>
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="mt-4 text-xs font-semibold text-orange-300 hover:text-orange-200"
                >
                  Clear filters
                </button>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

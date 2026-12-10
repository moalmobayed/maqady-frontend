"use client";

import { RefreshCw } from "@/components/ui/icons";
import { AdminMoviePrototypeNotice } from "./admin-movie-shared";
import { AdminMoviesListSkeleton } from "./admin-movies-list-skeleton";

export function AdminMoviesListLoadState({
  isError,
  message,
  onRetry,
}: {
  isError: boolean;
  message?: string;
  onRetry?: () => void;
}) {
  if (!isError) return <AdminMoviesListSkeleton />;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <AdminMoviePrototypeNotice />
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-orange-300">
          Catalog
        </p>
        <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
          Movies
        </h1>
      </div>
      <div
        role="alert"
        className="border border-red-400/20 bg-red-500/[0.06] p-5 text-sm text-red-100"
      >
        <p>{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-9 items-center gap-2 border border-red-300/30 px-3 text-xs font-medium text-red-100 hover:bg-red-400/10"
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Try again
        </button>
      </div>
    </div>
  );
}

"use client";

import { LoaderCircle, RefreshCw } from "@/components/ui/icons";

export function AdminMoviesListPagination({
  matches,
  loaded,
  total,
  hasNextPage,
  isLoadingMore,
  pageError,
  onLoadMore,
  onRetry,
}: {
  matches: number;
  loaded: number;
  total: number;
  hasNextPage: boolean;
  isLoadingMore: boolean;
  pageError?: string;
  onLoadMore: () => void;
  onRetry: () => void;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3 text-xs text-stone-500">
        <span>
          Showing {matches} matches · {loaded} of {total} loaded
        </span>
        {hasNextPage ? (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="inline-flex min-h-8 items-center gap-2 border border-white/[0.12] px-3 text-xs font-medium text-stone-200 hover:border-orange-400/50 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoadingMore && (
              <LoaderCircle
                aria-hidden="true"
                className="size-3.5 animate-spin"
              />
            )}
            {isLoadingMore ? "Loading" : "Load more"}
          </button>
        ) : (
          <span>All catalog pages loaded</span>
        )}
      </div>
      {pageError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-red-400/20 px-4 py-3 text-xs text-red-100"
        >
          <span>{pageError}</span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-8 items-center gap-2 border border-red-300/30 px-3 font-medium hover:bg-red-400/10"
          >
            <RefreshCw aria-hidden="true" className="size-3.5" />
            Retry
          </button>
        </div>
      )}
    </>
  );
}

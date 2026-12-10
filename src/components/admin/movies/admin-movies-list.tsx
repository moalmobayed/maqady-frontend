"use client";

import { Archive } from "@/components/ui/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import {
  AdminMovieArchiveError,
  useAdminMoviesInfinite,
  useArchiveAdminMovies,
  useDeleteAdminMovie,
} from "@/lib/admin/movies/client-queries";
import {
  filterAdminMovies,
  isAdminMovieStatus,
} from "@/lib/admin/movies/queries";
import type { AdminMovieStatusFilter } from "@/lib/admin/movies/types";
import {
  AdminMoviePrototypeNotice,
} from "./admin-movie-shared";
import { AdminMoviesListFilters } from "./admin-movies-list-filters";
import { AdminMoviesListHeader } from "./admin-movies-list-header";
import { AdminMoviesListLoadState } from "./admin-movies-list-load-state";
import { AdminMoviesListPagination } from "./admin-movies-list-pagination";
import { AdminMoviesListTable } from "./admin-movies-list-table";

export function AdminMoviesList() {
  const moviesQuery = useAdminMoviesInfinite();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToast();
  const archiveMutation = useArchiveAdminMovies();
  const deleteMutation = useDeleteAdminMovie();
  const archiveSubmissionInProgress = useRef(false);
  const deleteSubmissionInProgress = useRef(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [archivedIdsInView, setArchivedIdsInView] = useState<string[]>([]);
  const [deletedIdsInView, setDeletedIdsInView] = useState<string[]>([]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [archiveRequest, setArchiveRequest] = useState<{
    ids: string[];
    source: "delete" | "archive";
  } | null>(null);
  const query = searchParams.get("q") ?? "";

  if (moviesQuery.isPending) {
    return <AdminMoviesListLoadState isError={false} />;
  }
  if (moviesQuery.isError && !moviesQuery.data) {
    return (
      <AdminMoviesListLoadState
        isError
        message={moviesQuery.error.message}
        onRetry={() => void moviesQuery.refetch()}
      />
    );
  }

  const pages = moviesQuery.data?.pages ?? [];
  const firstPage = pages[0];
  if (!firstPage) {
    return (
      <AdminMoviesListLoadState
        isError
        message="The movies service returned no catalog page."
        onRetry={() => void moviesQuery.refetch()}
      />
    );
  }

  const catalogMovies = pages.flatMap((page) => page.items);
  const deletedIdsInCatalog = new Set(
    deletedIdsInView.filter((id) =>
      catalogMovies.some((movie) => movie.id === id),
    ),
  );
  const loadedMovies = catalogMovies.filter(
    (movie) => !deletedIdsInCatalog.has(movie.id),
  );
  const archivedInView = new Set(archivedIdsInView);
  const movies = loadedMovies.map((movie) =>
    archivedInView.has(movie.id) && movie.status !== "archived"
      ? { ...movie, status: "archived" as const }
      : movie,
  );
  const total = Math.max(0, firstPage.total - deletedIdsInCatalog.size);
  const requestedStatus = searchParams.get("status");
  const activeStatus: AdminMovieStatusFilter =
    requestedStatus === "all" || isAdminMovieStatus(requestedStatus)
      ? requestedStatus
      : "all";
  const counts: Record<AdminMovieStatusFilter, number> = {
    all: total,
    now_showing: firstPage.statusCounts.nowShowing,
    coming_soon: firstPage.statusCounts.comingSoon,
    draft: firstPage.statusCounts.draft,
    archived: firstPage.statusCounts.archived,
  };

  for (const id of archivedIdsInView) {
    const original = catalogMovies.find((movie) => movie.id === id);
    if (original && original.status !== "archived") {
      counts[original.status] = Math.max(0, counts[original.status] - 1);
      counts.archived += 1;
    }
  }

  for (const id of deletedIdsInCatalog) {
    const original = catalogMovies.find((movie) => movie.id === id);
    if (original) {
      const status =
        archivedInView.has(id) && original.status !== "archived"
          ? "archived"
          : original.status;
      counts[status] = Math.max(0, counts[status] - 1);
    }
  }

  const filteredMovies = filterAdminMovies(movies, {
    status: activeStatus,
    query,
  });
  const archiveTitle =
    archiveRequest?.ids.length === 1
      ? movies.find((movie) => movie.id === archiveRequest.ids[0])?.title ??
        "this movie"
      : `${archiveRequest?.ids.length ?? 0} movies`;
  const isDeleteRequest = archiveRequest?.source === "delete";

  function updateSearchParams(
    updates: { status?: AdminMovieStatusFilter; q?: string },
    addHistoryEntry = false,
  ) {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.status !== undefined) {
      if (updates.status === "all") params.delete("status");
      else params.set("status", updates.status);
    }
    if (updates.q !== undefined) {
      if (updates.q.trim()) params.set("q", updates.q);
      else params.delete("q");
    }
    const search = params.toString();
    const url = search ? `${pathname}?${search}` : pathname;
    const navigate = addHistoryEntry ? router.push : router.replace;
    navigate(url, { scroll: false });
  }

  function toggleVisibleSelection() {
    const allVisibleSelected =
      filteredMovies.length > 0 &&
      filteredMovies.every((movie) => selectedIds.includes(movie.id));
    setSelectedIds((current) =>
      allVisibleSelected
        ? current.filter(
            (id) => !filteredMovies.some((movie) => movie.id === id),
          )
        : [
            ...new Set([
              ...current,
              ...filteredMovies.map((movie) => movie.id),
            ]),
          ],
    );
  }

  function toggleMovieSelection(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id],
    );
  }

  async function confirmArchive() {
    if (
      !archiveRequest ||
      archiveMutation.isPending ||
      archiveSubmissionInProgress.current
    ) {
      return;
    }
    archiveSubmissionInProgress.current = true;
    setRequestError(null);
    try {
      const result = await archiveMutation.mutateAsync(
        archiveRequest.ids.map(Number),
      );
      const archivedIds = [
        ...result.archivedIds,
        ...result.alreadyArchivedIds,
      ].map(String);
      const idsToArchive = new Set(archivedIds);
      setArchivedIdsInView((current) => [
        ...new Set([...current, ...archivedIds]),
      ]);
      setSelectedIds((current) =>
        current.filter((id) => !idsToArchive.has(id)),
      );
      setArchiveRequest(null);

      const newlyArchived = result.archivedIds.length;
      const alreadyArchived = result.alreadyArchivedIds.length;
      showToast({
        title:
          newlyArchived > 0
            ? "Movies archived"
            : "Movies already archived",
        message:
          newlyArchived > 0
            ? `${newlyArchived} movie${newlyArchived === 1 ? "" : "s"} archived.${
                alreadyArchived > 0
                  ? ` ${alreadyArchived} already archived.`
                  : ""
              }`
            : `${alreadyArchived} selected movie${
                alreadyArchived === 1 ? " was" : "s were"
              } already archived.`,
        variant: "success",
      });
    } catch (error) {
      const message =
        error instanceof AdminMovieArchiveError && error.code === "NOT_FOUND"
          ? error.missingIds.length > 0
            ? `No movies were archived. These IDs were not found: ${error.missingIds.join(", ")}.`
            : `No movies were archived. ${error.message}`
          : error instanceof Error
            ? error.message
            : "We couldn't archive the selected movies. Please try again.";
      setRequestError(message);
    } finally {
      archiveSubmissionInProgress.current = false;
    }
  }

  async function confirmDelete() {
    if (
      !archiveRequest ||
      archiveRequest.source !== "delete" ||
      archiveRequest.ids.length !== 1 ||
      deleteMutation.isPending ||
      deleteSubmissionInProgress.current
    ) {
      return;
    }

    const movieId = Number(archiveRequest.ids[0]);
    if (!Number.isSafeInteger(movieId) || movieId <= 0) {
      setRequestError("This movie has an invalid ID and could not be deleted.");
      return;
    }

    deleteSubmissionInProgress.current = true;
    setRequestError(null);
    try {
      await deleteMutation.mutateAsync(movieId);
      const deletedId = String(movieId);
      setDeletedIdsInView((current) => [...new Set([...current, deletedId])]);
      setSelectedIds((current) => current.filter((id) => id !== deletedId));
      setArchiveRequest(null);
      showToast({
        title: "Movie deleted",
        message: `${archiveTitle} was permanently deleted.`,
        variant: "success",
      });
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "We couldn't delete this movie. Please try again.",
      );
    } finally {
      deleteSubmissionInProgress.current = false;
    }
  }

  function closeArchiveRequest() {
    if (
      archiveMutation.isPending ||
      deleteMutation.isPending ||
      archiveSubmissionInProgress.current ||
      deleteSubmissionInProgress.current
    ) return;
    setArchiveRequest(null);
    setRequestError(null);
  }

  function clearFilters() {
    setSelectedIds([]);
    updateSearchParams({ q: "", status: "all" }, true);
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <AdminMoviePrototypeNotice />
      <AdminMoviesListHeader total={total} />
      <AdminMoviesListFilters
        query={query}
        activeStatus={activeStatus}
        counts={counts}
        onQueryChange={(nextQuery) => {
          if (nextQuery !== query) setSelectedIds([]);
          updateSearchParams({ q: nextQuery });
        }}
        onStatusChange={(nextStatus) => {
          if (activeStatus === nextStatus) return;
          setSelectedIds([]);
          updateSearchParams({ status: nextStatus }, true);
        }}
      />

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-orange-500/25 bg-orange-500/[0.06] px-4 py-2.5">
          <p className="text-sm text-stone-200">{selectedIds.length} selected</p>
          <button
            type="button"
            onClick={() => {
              setRequestError(null);
              setArchiveRequest({ ids: selectedIds, source: "archive" })
            }}
            className="inline-flex min-h-8 items-center gap-2 border border-white/15 px-3 text-xs font-medium text-stone-100 hover:border-orange-400/60"
          >
            <Archive aria-hidden="true" className="size-3.5" />
            Archive selected
          </button>
        </div>
      )}

      <div className="overflow-hidden border border-white/[0.08] bg-[#151311]">
        <AdminMoviesListTable
          movies={filteredMovies}
          selectedIds={selectedIds}
          hasNextPage={Boolean(moviesQuery.hasNextPage)}
          onToggleVisibleSelection={toggleVisibleSelection}
          onToggleMovieSelection={toggleMovieSelection}
          onDelete={(ids) =>
            {
              setRequestError(null);
              setArchiveRequest({ ids, source: "delete" });
            }
          }
          onClearFilters={clearFilters}
        />
        <AdminMoviesListPagination
          matches={filteredMovies.length}
          loaded={loadedMovies.length}
          total={total}
          hasNextPage={Boolean(moviesQuery.hasNextPage)}
          isLoadingMore={moviesQuery.isFetchingNextPage}
          pageError={
            moviesQuery.isFetchNextPageError
              ? moviesQuery.error.message
              : undefined
          }
          onLoadMore={() => void moviesQuery.fetchNextPage()}
          onRetry={() => void moviesQuery.fetchNextPage()}
        />
      </div>

      <ConfirmationDialog
        open={archiveRequest?.source === "archive"}
        onClose={closeArchiveRequest}
        onConfirm={confirmArchive}
        title="Archive movie"
        description={`Archive ${
          archiveRequest?.ids.length === 1
            ? archiveTitle
            : `${archiveRequest?.ids.length ?? 0} selected movies`
        }? This will mark the selected records as archived.`}
        confirmLabel="Archive"
        intent="danger"
        pending={archiveMutation.isPending}
      >
        {requestError && (
          <p role="alert" className="mt-4 text-sm text-red-300">
            {requestError}
          </p>
        )}
      </ConfirmationDialog>

      <Modal
        open={isDeleteRequest}
        onClose={closeArchiveRequest}
        title={`Delete ${archiveTitle}?`}
        description={`Archive the movie to keep its record and history, or permanently delete ${archiveTitle}. Permanent deletion cannot be undone.`}
        size="md"
        variant="admin"
      >
        {requestError && (
          <p role="alert" className="mb-4 text-sm text-red-300">
            {requestError}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={confirmArchive}
            disabled={archiveMutation.isPending || deleteMutation.isPending}
            className="min-h-12 bg-[#f2601e] px-4 text-sm font-bold text-[#0d0b0a] hover:bg-[#ff7a3d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {archiveMutation.isPending ? "Archiving..." : "Archive instead"}
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={archiveMutation.isPending || deleteMutation.isPending}
            className="min-h-12 bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete permanently"}
          </button>
          <button
            type="button"
            onClick={closeArchiveRequest}
            disabled={archiveMutation.isPending || deleteMutation.isPending}
            className="min-h-12 px-4 text-sm text-stone-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:ml-auto"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </div>
  );
}

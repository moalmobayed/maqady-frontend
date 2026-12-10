"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Archive } from "@/components/ui/icons";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import {
  useTableQuery,
  type TableQueryState,
} from "@/components/ui/data-table";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import {
  AdminMovieArchiveError,
  adminMovieKeys,
  fetchAdminMoviesTablePage,
  useArchiveAdminMovies,
  useDeleteAdminMovie,
} from "@/lib/admin/movies/client-queries";
import {
  adminMovieStatusOptions,
  isAdminMovieStatus,
} from "@/lib/admin/movies/queries";
import type { AdminMovieStatusFilter } from "@/lib/admin/movies/types";
import {
} from "./admin-movie-shared";
import { AdminMoviesListFilters } from "./admin-movies-list-filters";
import { AdminMoviesListHeader } from "./admin-movies-list-header";
import { AdminMoviesListTable } from "./admin-movies-list-table";

const MOVIES_TABLE_KEY = [...adminMovieKeys.list, "page"] as const;

const sortOptions = [
  { value: "createdAt", label: "Date added" },
  { value: "title", label: "Title" },
  { value: "releaseDate", label: "Release date" },
  { value: "status", label: "Status" },
];

const statusFilterOptions = adminMovieStatusOptions
  .filter((option) => option.value !== "all")
  .map((option) => ({ value: option.value, label: option.label }));

export function AdminMoviesList() {
  const searchParams = useSearchParams();
  const requestedStatus = searchParams.get("status");
  const table = useTableQuery({
    queryKey: MOVIES_TABLE_KEY,
    fetchPage: fetchAdminMoviesTablePage,
    initial: {
      q: searchParams.get("q") ?? "",
      filters: isAdminMovieStatus(requestedStatus) ? { status: requestedStatus } : {},
    },
  });
  // Same cache entry as the table's query: it only reads the status counts that page carries.
  const countsQuery = useQuery({
    queryKey: [...MOVIES_TABLE_KEY, table.requestState],
    queryFn: ({ signal }) => fetchAdminMoviesTablePage(table.requestState, signal),
    placeholderData: keepPreviousData,
  });
  const showToast = useToast();
  const archiveMutation = useArchiveAdminMovies();
  const deleteMutation = useDeleteAdminMovie();
  const archiveSubmissionInProgress = useRef(false);
  const deleteSubmissionInProgress = useRef(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [archiveRequest, setArchiveRequest] = useState<{
    ids: string[];
    source: "delete" | "archive";
  } | null>(null);

  const movies = table.rows;
  const statusFilter = table.state.filters.status;
  const activeStatus: AdminMovieStatusFilter = isAdminMovieStatus(statusFilter)
    ? statusFilter
    : "all";
  const statusCounts = countsQuery.data?.statusCounts;
  const counts: Record<AdminMovieStatusFilter, number> | null = statusCounts
    ? {
        all:
          statusCounts.nowShowing +
          statusCounts.comingSoon +
          statusCounts.draft +
          statusCounts.archived,
        now_showing: statusCounts.nowShowing,
        coming_soon: statusCounts.comingSoon,
        draft: statusCounts.draft,
        archived: statusCounts.archived,
      }
    : null;

  const archiveTitle =
    archiveRequest?.ids.length === 1
      ? movies.find((movie) => movie.id === archiveRequest.ids[0])?.title ??
        "this movie"
      : `${archiveRequest?.ids.length ?? 0} movies`;
  const isDeleteRequest = archiveRequest?.source === "delete";

  function changeTable(next: TableQueryState) {
    if (
      next.q !== table.state.q ||
      JSON.stringify(next.filters) !== JSON.stringify(table.state.filters)
    ) {
      setSelectedIds([]);
    }
    table.setState(next);
  }

  function changeStatus(status: AdminMovieStatusFilter) {
    if (status === activeStatus) return;
    changeTable({
      ...table.state,
      filters: { ...table.state.filters, status: status === "all" ? "" : status },
    });
  }

  function toggleVisibleSelection() {
    const allVisibleSelected =
      movies.length > 0 &&
      movies.every((movie) => selectedIds.includes(movie.id));
    setSelectedIds((current) =>
      allVisibleSelected
        ? current.filter((id) => !movies.some((movie) => movie.id === id))
        : [...new Set([...current, ...movies.map((movie) => movie.id)])],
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
    changeTable({ ...table.state, q: "", filters: {} });
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      <AdminMoviesListHeader total={counts?.all ?? null} />
      <AdminMoviesListFilters
        activeStatus={activeStatus}
        counts={counts}
        onStatusChange={changeStatus}
      />

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-orange-500/25 bg-orange-500/[0.06] px-4 py-2.5">
          <p className="text-sm text-stone-200">{selectedIds.length} selected</p>
          <button
            type="button"
            onClick={() => {
              setRequestError(null);
              setArchiveRequest({ ids: selectedIds, source: "archive" });
            }}
            className="inline-flex min-h-8 items-center gap-2 border border-white/15 px-3 text-xs font-medium text-stone-100 hover:border-orange-400/60"
          >
            <Archive aria-hidden="true" className="size-3.5" />
            Archive selected
          </button>
        </div>
      )}

      <AdminMoviesListTable
        movies={movies}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={changeTable}
        toolbar={{
          search: { placeholder: "Search title or credited person" },
          filters: [{ id: "status", label: "Status", options: statusFilterOptions }],
          sortOptions,
        }}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        selectedIds={selectedIds}
        onToggleVisibleSelection={toggleVisibleSelection}
        onToggleMovieSelection={toggleMovieSelection}
        onDelete={(ids) => {
          setRequestError(null);
          setArchiveRequest({ ids, source: "delete" });
        }}
        onClearFilters={clearFilters}
      />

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

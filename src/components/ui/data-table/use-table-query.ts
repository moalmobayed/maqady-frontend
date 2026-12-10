"use client";

import { keepPreviousData, useQuery, type QueryKey } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toApiError } from "@/lib/http/client";
import type { PageResult, TableQueryState } from "./types";

const SEARCH_DEBOUNCE_MS = 300;

export const DEFAULT_PAGE_SIZE = 25;

export function initialTableState(overrides: Partial<TableQueryState> = {}): TableQueryState {
  return { page: 1, pageSize: DEFAULT_PAGE_SIZE, sort: null, order: "desc", q: "", filters: {}, ...overrides };
}

/**
 * Holds a table's page, sort, filters and search, and loads the matching page with TanStack
 * Query. The previous page stays on screen while the next one loads, and search waits for
 * typing to pause.
 */
export function useTableQuery<T>({
  queryKey,
  fetchPage,
  initial,
  enabled = true,
}: {
  queryKey: QueryKey;
  fetchPage: (state: TableQueryState, signal: AbortSignal) => Promise<PageResult<T>>;
  initial?: Partial<TableQueryState>;
  enabled?: boolean;
}) {
  const [state, setState] = useState<TableQueryState>(() => initialTableState(initial));
  const [debouncedQ, setDebouncedQ] = useState(state.q);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(state.q), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [state.q]);

  const requestState = useMemo(() => ({ ...state, q: debouncedQ.trim() }), [state, debouncedQ]);

  const query = useQuery({
    queryKey: [...queryKey, requestState],
    queryFn: ({ signal }) => fetchPage(requestState, signal),
    placeholderData: keepPreviousData,
    enabled,
  });

  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, query.data?.totalPages ?? 1);

  return {
    state,
    /** Changes the query; any change other than the page goes back to page 1. */
    setState: (next: TableQueryState) =>
      setState((current) => {
        const onlyPage =
          next.pageSize === current.pageSize &&
          next.sort === current.sort &&
          next.order === current.order &&
          next.q === current.q &&
          JSON.stringify(next.filters) === JSON.stringify(current.filters);
        return onlyPage ? next : { ...next, page: 1 };
      }),
    rows: query.data?.items ?? [],
    total,
    pageCount,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error ? toApiError(query.error) : null,
    refetch: () => void query.refetch(),
    /** The search and filters as sent to the API (debounced); for exports. */
    requestState,
  };
}

/**
 * Pages, sorts, filters and searches rows that are already in memory, giving the same
 * PageResult a server would. For small tables whose rows all load at once.
 */
export function pageLocally<T>(
  rows: readonly T[],
  state: TableQueryState,
  options: {
    sortBy?: Record<string, (row: T) => string | number | null>;
    filterBy?: Record<string, (row: T) => string | readonly string[] | null>;
    searchText?: (row: T) => string;
  } = {},
): PageResult<T> {
  const needle = state.q.trim().toLowerCase();
  let result = rows.filter((row) => {
    if (needle && options.searchText && !options.searchText(row).toLowerCase().includes(needle)) return false;
    for (const [id, wanted] of Object.entries(state.filters)) {
      if (!wanted) continue;
      const read = options.filterBy?.[id];
      if (!read) continue;
      const value = read(row);
      if (Array.isArray(value) ? !value.includes(wanted) : value !== wanted) return false;
    }
    return true;
  });
  const read = state.sort ? options.sortBy?.[state.sort] : undefined;
  if (read) {
    const direction = state.order === "asc" ? 1 : -1;
    result = [...result].sort((first, second) => {
      const a = read(first);
      const b = read(second);
      if (a === b) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b))) * direction;
    });
  }
  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
  const page = Math.min(state.page, totalPages);
  const start = (page - 1) * state.pageSize;
  return { items: result.slice(start, start + state.pageSize), page, pageSize: state.pageSize, total, totalPages };
}

/** The page-mode query string the admin list endpoints take. */
export function pageParams(state: TableQueryState, extra: Record<string, string | number | null | undefined> = {}) {
  const params: Record<string, string | number> = { page: state.page, pageSize: state.pageSize };
  if (state.sort) {
    params.sort = state.sort;
    params.order = state.order;
  }
  if (state.q) params.q = state.q;
  for (const [key, value] of Object.entries({ ...state.filters, ...extra })) {
    if (value !== "" && value !== null && value !== undefined) params[key] = value;
  }
  return params;
}

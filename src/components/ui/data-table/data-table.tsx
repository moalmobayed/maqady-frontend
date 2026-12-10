"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns3,
  RotateCw,
  Search,
  SlidersHorizontal,
  X,
} from "@/components/ui/icons";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Popover } from "./popover";
import { pagerButton, toolbarButton, toolbarSelect } from "./styles";
import type { DataTableColumnMeta, DataTableToolbar, TableQueryState } from "./types";

const PAGE_SIZES = [10, 25, 50, 100];

const panelLabel = "grid gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-500";

type DataTableProps<T> = {
  /** Every column needs an `id` (or an `accessorKey`); settings go on `meta` (DataTableColumnMeta). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  rows: readonly T[];
  total: number;
  pageCount: number;
  state: TableQueryState;
  onStateChange: (next: TableQueryState) => void;
  toolbar?: DataTableToolbar;
  isLoading?: boolean;
  isFetching?: boolean;
  error?: { message: string } | null;
  onRetry?: () => void;
  getRowId?: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  emptyMessage?: ReactNode;
  /** Remembers hidden columns in this browser under this key. */
  storageKey?: string;
  /** Text for screen readers describing the table. */
  caption: string;
  /** Columns hidden until the viewer shows them. */
  initiallyHidden?: readonly string[];
};

function readHidden(storageKey: string | undefined, fallback: readonly string[]): VisibilityState {
  const initial = Object.fromEntries(fallback.map((id) => [id, false]));
  if (!storageKey || typeof window === "undefined") return initial;
  try {
    const saved = window.localStorage.getItem(`table-columns:${storageKey}`);
    return saved ? (JSON.parse(saved) as VisibilityState) : initial;
  } catch {
    return initial;
  }
}

function metaOf<T>(column: { columnDef: ColumnDef<T, unknown> }): DataTableColumnMeta {
  return (column.columnDef.meta ?? {}) as DataTableColumnMeta;
}

/**
 * The admin table: TanStack Table on top of a server (or locally paged) page of rows, with
 * select filters, a sort select, a Columns menu, and a pager that goes to the first, last
 * or any typed page.
 */
export function DataTable<T>({
  columns,
  rows,
  total,
  pageCount,
  state,
  onStateChange,
  toolbar,
  isLoading = false,
  isFetching = false,
  error = null,
  onRetry,
  getRowId,
  onRowClick,
  emptyMessage = "Nothing matches these filters.",
  storageKey,
  caption,
  initiallyHidden = [],
}: DataTableProps<T>) {
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    readHidden(storageKey, initiallyHidden),
  );

  useEffect(() => {
    if (!storageKey) return;
    try {
      window.localStorage.setItem(`table-columns:${storageKey}`, JSON.stringify(columnVisibility));
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
  }, [columnVisibility, storageKey]);

  // TanStack Table v8 returns functions the React Compiler can't memoize; it skips this component.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows as T[],
    columns,
    getRowId,
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount,
  });

  const update = (patch: Partial<TableQueryState>) => onStateChange({ ...state, ...patch });
  const goTo = (page: number) => update({ page: Math.min(Math.max(1, Math.trunc(page) || 1), pageCount) });
  const from = total === 0 ? 0 : (state.page - 1) * state.pageSize + 1;
  const to = Math.min(total, state.page * state.pageSize);
  const hideable = table.getAllLeafColumns().filter((column) => !metaOf(column).alwaysVisible);
  const visibleCount = table.getVisibleLeafColumns().length;

  const hasSort = Boolean(toolbar?.sortOptions && toolbar.sortOptions.length > 0);
  const hasFilterPanel = hasSort || Boolean(toolbar?.filters && toolbar.filters.length > 0);
  const activeCount =
    (toolbar?.filters ?? []).filter((filter) => Boolean(state.filters[filter.id])).length;
  const canClear = activeCount > 0 || Boolean(state.sort);

  function sortByHeader(sortKey: string) {
    if (state.sort === sortKey) update({ order: state.order === "asc" ? "desc" : "asc" });
    else update({ sort: sortKey, order: "desc" });
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2 border border-b-0 border-white/[0.08] bg-[#151311] p-3">
        {toolbar?.search && (
          <label className="relative min-w-52 flex-1">
            <span className="sr-only">{toolbar.search.placeholder}</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-500" />
            <input
              type="search"
              value={state.q}
              onChange={(event) => update({ q: event.target.value })}
              placeholder={toolbar.search.placeholder}
              className={`${toolbarSelect} w-full pl-9`}
            />
          </label>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {isFetching && !isLoading && (
            <span role="status" className="inline-flex h-10 items-center gap-1.5 text-[11px] text-stone-500">
              <RotateCw aria-hidden="true" className="size-3.5 animate-spin" />
              Updating
            </span>
          )}
          {hasFilterPanel && (
            <Popover
              buttonClassName={`${toolbarButton} ${activeCount > 0 ? "border-orange-500/60 text-white" : ""}`}
              buttonLabel={activeCount > 0 ? `Filters, ${activeCount} active` : "Filters"}
              label={
                <>
                  <SlidersHorizontal aria-hidden="true" className="size-4" />
                  Filters
                  {activeCount > 0 && (
                    <span className="inline-flex size-5 items-center justify-center bg-orange-500 text-[11px] font-bold text-black">
                      {activeCount}
                    </span>
                  )}
                </>
              }
            >
              {(close) => (
                <div className="w-[min(20rem,calc(100vw-3rem))]">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-white">Filter &amp; sort</p>
                    <button type="button" aria-label="Close filters" onClick={close} className="inline-flex size-7 items-center justify-center text-stone-400 hover:text-white">
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                  <div className="grid gap-3">
                    {toolbar?.filters?.map((filter) => (
                      <label key={filter.id} className={panelLabel}>
                        {filter.label}
                        <select
                          value={state.filters[filter.id] ?? ""}
                          onChange={(event) => update({ filters: { ...state.filters, [filter.id]: event.target.value } })}
                          className={`${toolbarSelect} w-full`}
                        >
                          <option value="">{filter.allLabel ?? "All"}</option>
                          {filter.options.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                    {hasSort && (
                      <div className={`grid gap-3 ${toolbar?.filters?.length ? "border-t border-white/[0.08] pt-3" : ""}`}>
                        <label className={panelLabel}>
                          Sort by
                          <select
                            value={state.sort ?? ""}
                            onChange={(event) => update({ sort: event.target.value || null })}
                            className={`${toolbarSelect} w-full`}
                          >
                            <option value="">Default</option>
                            {toolbar?.sortOptions?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className={panelLabel}>
                          Order
                          <select
                            value={state.order}
                            onChange={(event) => update({ order: event.target.value === "asc" ? "asc" : "desc" })}
                            disabled={!state.sort}
                            className={`${toolbarSelect} w-full disabled:opacity-40`}
                          >
                            <option value="desc">Newest / highest first</option>
                            <option value="asc">Oldest / lowest first</option>
                          </select>
                        </label>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                    <button
                      type="button"
                      disabled={!canClear}
                      onClick={() => {
                        const cleared = { ...state.filters };
                        for (const filter of toolbar?.filters ?? []) delete cleared[filter.id];
                        update({ filters: cleared, sort: null, order: "desc" });
                      }}
                      className="text-[12px] font-semibold text-orange-300 hover:text-orange-200 disabled:cursor-not-allowed disabled:text-stone-600"
                    >
                      Clear all
                    </button>
                    <button type="button" onClick={close} className={`${toolbarButton} h-9 border-orange-500 bg-orange-500 text-black hover:bg-orange-400 hover:text-black`}>
                      Done
                    </button>
                  </div>
                </div>
              )}
            </Popover>
          )}
          <Popover
            buttonClassName={toolbarButton}
            label={
              <>
                <Columns3 aria-hidden="true" className="size-4" />
                Columns
              </>
            }
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-500">Show columns</p>
            <div className="grid max-h-72 gap-1 overflow-y-auto">
              {hideable.map((column) => {
                const meta = metaOf(column);
                const header = column.columnDef.header;
                const label = meta.label ?? (typeof header === "string" ? header : column.id);
                const isLastVisible = column.getIsVisible() && visibleCount <= 1;
                return (
                  <label key={column.id} className="flex min-h-8 cursor-pointer items-center gap-2 text-[13px] text-stone-200">
                    <input
                      type="checkbox"
                      checked={column.getIsVisible()}
                      disabled={isLastVisible}
                      onChange={column.getToggleVisibilityHandler()}
                      className="size-4 accent-orange-500"
                    />
                    {label}
                  </label>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setColumnVisibility(Object.fromEntries(initiallyHidden.map((id) => [id, false])))}
              className="mt-2 text-[12px] text-orange-300 hover:text-orange-200"
            >
              Reset columns
            </button>
          </Popover>
          {toolbar?.actions}
        </div>
      </div>

      <div className="overflow-x-auto border border-white/[0.08]">
        <table className="w-full min-w-max border-collapse text-left text-[13px]">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-[#1a1714] text-[10px] uppercase tracking-[0.12em] text-stone-500">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const meta = metaOf(header.column);
                  const sorted = meta.sortKey && state.sort === meta.sortKey ? state.order : null;
                  const content = header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext());
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                      className={`whitespace-nowrap border-b border-white/[0.08] px-3 py-2.5 font-semibold ${meta.className ?? ""}`}
                    >
                      {meta.sortKey ? (
                        <button
                          type="button"
                          onClick={() => sortByHeader(meta.sortKey as string)}
                          className="inline-flex items-center gap-1 border-0 bg-transparent p-0 uppercase hover:text-stone-200"
                        >
                          {content}
                          {sorted === "asc" ? (
                            <ArrowUp aria-hidden="true" className="size-3 text-orange-400" />
                          ) : sorted === "desc" ? (
                            <ArrowDown aria-hidden="true" className="size-3 text-orange-400" />
                          ) : (
                            <ArrowUpDown aria-hidden="true" className="size-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        content
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className={isFetching && !isLoading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {isLoading ? (
              Array.from({ length: Math.min(state.pageSize, 8) }, (_, index) => (
                <tr key={index} className="border-b border-white/[0.05]">
                  <td colSpan={visibleCount} className="px-3 py-3">
                    <div className="h-4 animate-pulse bg-white/[0.06]" />
                  </td>
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={visibleCount} className="px-3 py-10 text-center">
                  <p role="alert" className="text-sm text-rose-300">
                    {error.message}
                  </p>
                  {onRetry && (
                    <button type="button" onClick={onRetry} className={`${toolbarButton} mt-3`}>
                      <RotateCw aria-hidden="true" className="size-4" />
                      Try again
                    </button>
                  )}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={visibleCount} className="px-3 py-10 text-center text-sm text-stone-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={`border-b border-white/[0.05] hover:bg-white/[0.025] ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={`px-3 py-2.5 align-middle text-stone-200 ${metaOf(cell.column).className ?? ""}`}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pager
        page={state.page}
        pageCount={pageCount}
        pageSize={state.pageSize}
        from={from}
        to={to}
        total={total}
        onPage={goTo}
        onPageSize={(pageSize) => update({ pageSize })}
      />
    </div>
  );
}

function Pager({
  page,
  pageCount,
  pageSize,
  from,
  to,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageCount: number;
  pageSize: number;
  from: number;
  to: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}) {
  const inputId = useId();
  const [typed, setTyped] = useState(String(page));
  const [shownPage, setShownPage] = useState(page);
  if (shownPage !== page) {
    setShownPage(page);
    setTyped(String(page));
  }

  function submitTyped() {
    const wanted = Math.trunc(Number(typed));
    if (!Number.isFinite(wanted) || wanted < 1) {
      setTyped(String(page));
      return;
    }
    // A number past the end goes to the last page; the box shows where it landed.
    const target = Math.min(wanted, Math.max(1, pageCount));
    setTyped(String(target));
    if (target !== page) onPage(target);
  }

  return (
    <nav
      aria-label="Table pages"
      className="flex flex-wrap items-center justify-between gap-3 border border-t-0 border-white/[0.08] bg-[#151311] px-3 py-2.5 text-[12px] text-stone-400"
    >
      <p>
        {total === 0 ? "No rows" : `Showing ${from.toLocaleString("en-US")}–${to.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="mr-2 flex items-center gap-2">
          Rows
          <select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))} className={`${toolbarSelect} h-9`}>
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button type="button" aria-label="First page" disabled={page <= 1} onClick={() => onPage(1)} className={pagerButton}>
          <ChevronsLeft aria-hidden="true" className="size-4" />
        </button>
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} className={pagerButton}>
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submitTyped();
          }}
          className="flex items-center gap-1.5 px-1"
        >
          <label htmlFor={inputId} className="sr-only">
            Go to page
          </label>
          Page
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={1}
            max={pageCount}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            onBlur={submitTyped}
            className={`${toolbarSelect} h-9 w-16 text-center`}
          />
          of {pageCount.toLocaleString("en-US")}
        </form>
        <button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => onPage(page + 1)} className={pagerButton}>
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
        <button type="button" aria-label="Last page" disabled={page >= pageCount} onClick={() => onPage(pageCount)} className={pagerButton}>
          <ChevronsRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </nav>
  );
}

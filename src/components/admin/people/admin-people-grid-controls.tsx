"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCw,
  Search,
  SlidersHorizontal,
  X,
} from "@/components/ui/icons";
import { useId, useState } from "react";
import { Popover, type DataTableToolbar, type TableQueryState } from "@/components/ui/data-table";
import { pagerButton, toolbarButton, toolbarSelect } from "@/components/ui/data-table/styles";

/** Page sizes that fill whole rows of a 2-, 3- or 4-column grid. */
export const PEOPLE_GRID_PAGE_SIZES = [12, 24, 48, 96];

const panelLabel = "grid gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-500";

/**
 * The search box and "Filters" popover of the admin DataTable, for the card grid: the same
 * look and the same `TableQueryState` updates, without the table's Columns menu.
 */
export function PeopleGridToolbar({
  state,
  onStateChange,
  toolbar,
  isFetching,
}: {
  state: TableQueryState;
  onStateChange: (next: TableQueryState) => void;
  toolbar: DataTableToolbar;
  isFetching: boolean;
}) {
  const update = (patch: Partial<TableQueryState>) => onStateChange({ ...state, ...patch });
  const filters = toolbar.filters ?? [];
  const sortOptions = toolbar.sortOptions ?? [];
  const activeCount = filters.filter((filter) => Boolean(state.filters[filter.id])).length;
  const canClear = activeCount > 0 || Boolean(state.sort);

  return (
    <div className="flex flex-wrap items-center gap-2 border border-white/[0.08] bg-[#151311] p-3">
      {toolbar.search && (
        <label className="relative min-w-0 flex-1 basis-52">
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
        {isFetching && (
          <span role="status" className="inline-flex h-10 items-center gap-1.5 text-[11px] text-stone-500">
            <RotateCw aria-hidden="true" className="size-3.5 animate-spin" />
            Updating
          </span>
        )}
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
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={close}
                  className="inline-flex size-7 items-center justify-center text-stone-400 hover:text-white"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <div className="grid gap-3">
                {filters.map((filter) => (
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
                {sortOptions.length > 0 && (
                  <div className={`grid gap-3 ${filters.length ? "border-t border-white/[0.08] pt-3" : ""}`}>
                    <label className={panelLabel}>
                      Sort by
                      <select
                        value={state.sort ?? ""}
                        onChange={(event) => update({ sort: event.target.value || null })}
                        className={`${toolbarSelect} w-full`}
                      >
                        <option value="">Default</option>
                        {sortOptions.map((option) => (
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
                    for (const filter of filters) delete cleared[filter.id];
                    update({ filters: cleared, sort: null, order: "desc" });
                  }}
                  className="text-[12px] font-semibold text-orange-300 hover:text-orange-200 disabled:cursor-not-allowed disabled:text-stone-600"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={close}
                  className={`${toolbarButton} h-9 border-orange-500 bg-orange-500 text-black hover:bg-orange-400 hover:text-black`}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </Popover>
        {toolbar.actions}
      </div>
    </div>
  );
}

/** The DataTable pager ("Showing x–y of N", per-page select, first/prev/typed page/next/last), for the grid. */
export function PeopleGridPager({
  state,
  onStateChange,
  pageCount,
  total,
}: {
  state: TableQueryState;
  onStateChange: (next: TableQueryState) => void;
  pageCount: number;
  total: number;
}) {
  const { page, pageSize } = state;
  const inputId = useId();
  const [typed, setTyped] = useState(String(page));
  const [shownPage, setShownPage] = useState(page);
  if (shownPage !== page) {
    setShownPage(page);
    setTyped(String(page));
  }

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const onPage = (next: number) =>
    onStateChange({ ...state, page: Math.min(Math.max(1, Math.trunc(next) || 1), pageCount) });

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
      aria-label="People pages"
      className="flex flex-wrap items-center justify-between gap-3 border border-white/[0.08] bg-[#151311] px-3 py-2.5 text-[12px] text-stone-400"
    >
      <p>
        {total === 0
          ? "No people"
          : `Showing ${from.toLocaleString("en-US")}–${to.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="mr-2 flex items-center gap-2">
          Per page
          <select
            value={pageSize}
            onChange={(event) => onStateChange({ ...state, pageSize: Number(event.target.value) })}
            className={`${toolbarSelect} h-9`}
          >
            {PEOPLE_GRID_PAGE_SIZES.map((size) => (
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

"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { AdminPanel } from "@/components/admin/admin-panel";
import {
  formatEgp,
  formatPercent,
  formatPercentChange,
} from "@/components/admin/overview-formatters";
import {
  DataTable,
  initialTableState,
  pageLocally,
  type DataTableColumnMeta,
  type DataTableToolbar,
  type TableQueryState,
} from "@/components/ui/data-table";
import type {
  AdminTheaterFilter,
  TheaterOverview,
} from "@/lib/admin/overview-data";

type AdminRevenueByTheaterPanelProps = {
  theaters: TheaterOverview[];
  theaterFilter: AdminTheaterFilter;
  onSelectTheater: (theaterId: number) => void;
};

type Column = ColumnDef<TheaterOverview> & { meta?: DataTableColumnMeta };

const toolbar: DataTableToolbar = {
  search: { placeholder: "Search theaters" },
  sortOptions: [
    { value: "revenue", label: "Revenue" },
    { value: "name", label: "Theater name" },
    { value: "tickets", label: "Tickets" },
    { value: "occupancy", label: "Occupancy" },
    { value: "averageTicket", label: "Avg ticket" },
    { value: "onlineShare", label: "Online share" },
    { value: "change", label: "Vs prev" },
  ],
};

const sortBy: Record<string, (theater: TheaterOverview) => string | number | null> = {
  revenue: (theater) => theater.revenue,
  name: (theater) => theater.name,
  tickets: (theater) => theater.tickets,
  occupancy: (theater) => theater.occupancy,
  averageTicket: (theater) => theater.averageTicket,
  onlineShare: (theater) => theater.onlineShare,
  change: (theater) => theater.change,
};

const numberCell = "text-right tabular-nums";

export function AdminRevenueByTheaterPanel({
  theaters,
  theaterFilter,
  onSelectTheater,
}: AdminRevenueByTheaterPanelProps) {
  const [state, setState] = useState<TableQueryState>(() =>
    initialTableState({ sort: "revenue", order: "desc", pageSize: 10 }),
  );
  const maxRevenue = Math.max(0, ...theaters.map((theater) => theater.revenue));
  const page = useMemo(
    () => pageLocally(theaters, state, { sortBy, searchText: (theater) => theater.name }),
    [theaters, state],
  );

  const columns = useMemo<Column[]>(
    () => [
      {
        id: "name",
        header: "Theater",
        meta: { sortKey: "name", alwaysVisible: true },
        cell: ({ row: { original: theater } }) => {
          const isSelected = theaterFilter === theater.id;
          return (
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectTheater(theater.id)}
              className={`inline-flex min-h-8 items-center gap-2.5 text-left font-medium hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 ${
                isSelected ? "text-orange-200" : "text-stone-100"
              }`}
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0"
                style={{ backgroundColor: theater.color }}
              />
              <span className="whitespace-nowrap">{theater.name}</span>
            </button>
          );
        },
      },
      {
        id: "revenue",
        header: "Revenue",
        meta: { sortKey: "revenue" },
        cell: ({ row: { original: theater } }) => {
          const revenueWidth = maxRevenue
            ? Math.min((theater.revenue / maxRevenue) * 100, 100)
            : 0;
          return (
            <div className="grid min-w-[180px] grid-cols-[minmax(70px,1fr)_auto] items-center gap-3">
              <span className="h-2 bg-white/[0.08]">
                <span
                  className="block h-full"
                  style={{
                    width: `${revenueWidth}%`,
                    backgroundColor: theater.color,
                  }}
                />
              </span>
              <span className="whitespace-nowrap text-sm tabular-nums text-stone-100">
                {formatEgp(theater.revenue)}
              </span>
            </div>
          );
        },
      },
      {
        id: "tickets",
        header: "Tickets",
        meta: { sortKey: "tickets", className: numberCell },
        cell: ({ row: { original: theater } }) =>
          new Intl.NumberFormat("en-US").format(theater.tickets),
      },
      {
        id: "occupancy",
        header: "Occupancy",
        meta: { sortKey: "occupancy", className: numberCell },
        cell: ({ row: { original: theater } }) => formatPercent(theater.occupancy),
      },
      {
        id: "averageTicket",
        header: "Avg ticket",
        meta: { sortKey: "averageTicket", className: numberCell },
        cell: ({ row: { original: theater } }) =>
          theater.averageTicket === null ? "—" : formatEgp(theater.averageTicket),
      },
      {
        id: "onlineShare",
        header: "Online / at cinema",
        meta: { sortKey: "onlineShare" },
        cell: ({ row: { original: theater } }) => (
          <div className="grid min-w-[150px] grid-cols-[minmax(56px,1fr)_auto] items-center gap-2.5">
            <span
              className="flex h-2 overflow-hidden bg-white/[0.06]"
              aria-hidden="true"
            >
              <span
                className="h-full bg-stone-100"
                style={{ width: `${Math.min(theater.onlineShare, 100)}%` }}
              />
              <span
                className="h-full bg-amber-400"
                style={{ width: `${Math.min(theater.paidAtCinemaShare, 100)}%` }}
              />
            </span>
            <span className="whitespace-nowrap text-xs tabular-nums text-stone-300">
              {formatPercent(theater.onlineShare)} /{" "}
              {formatPercent(theater.paidAtCinemaShare)}
            </span>
          </div>
        ),
      },
      {
        id: "change",
        header: "Vs prev",
        meta: { sortKey: "change", className: numberCell },
        cell: ({ row: { original: theater } }) => (
          <span
            className={
              theater.change === null || theater.change === 0
                ? "text-stone-400"
                : theater.change > 0
                  ? "text-emerald-300"
                  : "text-rose-300"
            }
          >
            {formatPercentChange(theater.change)}
          </span>
        ),
      },
    ],
    [maxRevenue, onSelectTheater, theaterFilter],
  );

  return (
    <AdminPanel
      title="Revenue by theater"
      aside={
        <span className="hidden text-xs text-stone-300 sm:block">
          Click a theater to drill down
        </span>
      }
    >
      <DataTable
        caption="Revenue by theater for this period"
        storageKey="admin-overview-theaters"
        columns={columns}
        rows={page.items}
        total={page.total}
        pageCount={page.totalPages}
        state={{ ...state, page: page.page }}
        onStateChange={(next) =>
          setState((current) =>
            next.page !== current.page &&
            next.pageSize === current.pageSize &&
            next.sort === current.sort &&
            next.order === current.order &&
            next.q === current.q
              ? next
              : { ...next, page: 1 },
          )
        }
        toolbar={toolbar}
        getRowId={(theater) => String(theater.id)}
        emptyMessage={
          state.q ? "No theaters match this search." : "No theater revenue data for this period."
        }
      />
    </AdminPanel>
  );
}

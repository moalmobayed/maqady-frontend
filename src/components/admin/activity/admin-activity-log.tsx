"use client";

import { Activity } from "@/components/ui/icons";
import { useMemo } from "react";
import { activityColumns, titleCase } from "@/components/admin/activity/admin-activity-table";
import {
  DataTable,
  useTableQuery,
  type DataTableToolbar,
} from "@/components/ui/data-table";
import {
  adminActivityKeys,
  fetchAdminActivityPage,
} from "@/lib/admin/activity/queries";
import { LIST_PERIOD_OPTIONS } from "@/lib/admin/list-query";
import { useAdminStaffOptions } from "@/lib/admin/staff/queries";

/** The item types the API records today (its `entityType` filter). */
const ENTITY_TYPES = [
  "booking",
  "payment",
  "showtime",
  "movie",
  "movie_photo",
  "movie_video",
  "person",
  "theater",
  "theater_photo",
  "theater_special_date",
  "hall",
  "customer",
  "staff_user",
  "session",
  "export",
];

export function AdminActivityLog() {
  const table = useTableQuery({
    queryKey: adminActivityKeys.list,
    fetchPage: fetchAdminActivityPage,
  });
  const staffOptions = useAdminStaffOptions();

  const toolbar = useMemo<DataTableToolbar>(
    () => ({
      filters: [
        {
          id: "actorKind",
          label: "Actor",
          options: [
            { value: "staff", label: "Staff" },
            { value: "customer", label: "Customer" },
            { value: "system", label: "System" },
          ],
        },
        {
          id: "staffUserId",
          label: "Staff member",
          allLabel: "Anyone",
          options: staffOptions.data ?? [],
        },
        {
          id: "entityType",
          label: "Item type",
          options: ENTITY_TYPES.map((type) => ({ value: type, label: titleCase(type) })),
        },
        { id: "period", label: "Period", allLabel: "All time", options: LIST_PERIOD_OPTIONS },
      ],
      sortOptions: [{ value: "occurredAt", label: "Time" }],
    }),
    [staffOptions.data],
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
            Admin workspace
          </p>
          <h1 className="font-cinema-display mt-2 text-4xl font-bold uppercase tracking-wide text-stone-100 sm:text-5xl">
            Activity log
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-400">
            Review recent actions across your cinema operations.
          </p>
        </div>
        <div className="flex min-h-14 items-center gap-4 border border-white/[0.08] bg-[#151311] px-5">
          <Activity aria-hidden="true" className="size-5 text-orange-300" />
          <div>
            <p className="font-sans text-2xl font-semibold leading-none tracking-tight tabular-nums text-stone-100">
              {table.total.toLocaleString("en-GB")}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-stone-400">
              {Object.values(table.state.filters).some(Boolean) ? "Matching events" : "Total events"}
            </p>
          </div>
        </div>
      </header>

      <DataTable
        caption="Activity log"
        storageKey="admin-activity"
        columns={activityColumns}
        rows={table.rows}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={table.setState}
        toolbar={toolbar}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        getRowId={(entry) => String(entry.id)}
        emptyMessage="No activity matches these filters."
      />
    </div>
  );
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Armchair,
  Building2,
  CalendarDays,
  Clock,
  Pencil,
  Plus,
  Rows3,
  Trash2,
} from "@/components/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import type { ColumnDef } from "@tanstack/react-table";
import {
  DataTable,
  pageParams,
  useTableQuery,
  type PageResult,
  type TableQueryState,
} from "@/components/ui/data-table";
import { AdminApiError, theatersApi } from "@/lib/admin/theaters/api";
import type { Money, TheaterListItem } from "@/lib/admin/theaters/types";
import {
  PageTitle,
  StatCard,
  TheaterStatusBadge,
  TheaterThumb,
  dangerIconButton,
  egp,
  formatCount,
  hoursText,
  iconButton,
  primaryButton,
} from "./theater-ui";

export const THEATERS_KEY = ["admin", "theaters"] as const;
const THEATERS_TABLE_KEY = [...THEATERS_KEY, "page"] as const;

const sortOptions = [
  { value: "createdAt", label: "Date added" },
  { value: "name", label: "Name" },
  { value: "city", label: "City" },
  { value: "status", label: "Status" },
];

const statusOptions = [
  { value: "active", label: "Active" },
  { value: "sales_paused", label: "Sales paused" },
  { value: "draft", label: "Draft" },
];

async function fetchTheatersPage(state: TableQueryState, signal: AbortSignal): Promise<PageResult<TheaterListItem>> {
  const data = await theatersApi.page(pageParams(state), signal);
  return {
    items: data.items,
    total: data.total ?? data.items.length,
    page: data.page ?? state.page,
    pageSize: data.pageSize ?? state.pageSize,
    totalPages: Math.max(1, data.totalPages ?? 1),
  };
}

function theaterColumns({
  revenueById,
  hasRevenue,
  onEdit,
  onDelete,
}: {
  revenueById: Map<number, Money>;
  hasRevenue: boolean;
  onEdit: (theater: TheaterListItem) => void;
  onDelete: (theater: TheaterListItem) => void;
}): ColumnDef<TheaterListItem>[] {
  return [
    {
      id: "name",
      header: "Theater",
      meta: { label: "Theater", sortKey: "name", alwaysVisible: true, className: "min-w-[230px]" },
      cell: ({ row }) => {
        const theater = row.original;
        return (
          <Link href={`/admin/theaters/${theater.id}`} className="flex min-w-0 items-center gap-3 text-stone-100">
            <TheaterThumb name={theater.name} cover={theater.cover} />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-[15px] font-bold">{theater.name}</span>
              <span className="max-w-72 truncate text-xs text-stone-400">
                {theater.district} · {theater.address}
              </span>
            </span>
          </Link>
        );
      },
    },
    {
      id: "city",
      header: "City",
      meta: { label: "City", sortKey: "city" },
      cell: ({ row }) => <span className="text-[13px] text-stone-300">{row.original.city}</span>,
    },
    {
      id: "halls",
      header: "Halls",
      meta: { label: "Halls" },
      cell: ({ row }) => <span className="font-mono">{row.original.hallCount}</span>,
    },
    {
      id: "seats",
      header: "Seats",
      meta: { label: "Seats" },
      cell: ({ row }) => <span className="font-mono">{formatCount(row.original.seatCount)}</span>,
    },
    {
      id: "today",
      header: "Today",
      meta: { label: "Today" },
      cell: ({ row }) => {
        const theater = row.original;
        const open = theater.status !== "draft" && theater.openState.isOpen;
        return (
          <span className="flex items-center gap-2 font-mono text-[13px] text-stone-300">
            <span
              role="img"
              aria-label={open ? "Open now" : "Closed now"}
              className={`size-2 rounded-full ${open ? "bg-emerald-400" : "bg-stone-500"}`}
            />
            {hoursText(theater.today)}
          </span>
        );
      },
    },
    {
      id: "boxOffice",
      header: "Box office",
      meta: { label: "Box office" },
      cell: ({ row }) => (
        <span className="font-mono text-[13px] text-stone-300">{row.original.mainPhone?.number ?? "—"}</span>
      ),
    },
    {
      id: "revenue30d",
      header: "Revenue · 30d",
      meta: { label: "Revenue · 30d" },
      cell: ({ row }) => (
        <span className="font-mono text-[13px] font-semibold">
          {hasRevenue ? egp(revenueById.get(row.original.id) ?? { amount: 0, currency: "EGP" }) : "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      meta: { label: "Status", sortKey: "status" },
      cell: ({ row }) => <TheaterStatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: () => <span className="block text-right">Actions</span>,
      meta: { label: "Actions", alwaysVisible: true },
      cell: ({ row }) => (
        <span className="flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(row.original)}
            aria-label={`Edit ${row.original.name}`}
            className={iconButton}
          >
            <Pencil aria-hidden="true" className="size-[15px]" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(row.original)}
            aria-label={`Delete ${row.original.name}`}
            className={dangerIconButton}
          >
            <Trash2 aria-hidden="true" className="size-[15px]" />
          </button>
        </span>
      ),
    },
  ];
}

export function TheatersList() {
  const router = useRouter();
  // Every theater, for the totals above the table; theaters are few.
  const theaters = useQuery({ queryKey: THEATERS_KEY, queryFn: theatersApi.list });
  const table = useTableQuery({
    queryKey: THEATERS_TABLE_KEY,
    fetchPage: fetchTheatersPage,
    initial: { sort: "name", order: "asc" },
  });
  const revenue = useQuery({
    queryKey: ["admin", "overview", "30d"],
    queryFn: () => theatersApi.overview("30d"),
  });
  const [deleting, setDeleting] = useState<TheaterListItem | null>(null);

  const items = theaters.data ?? [];
  const revenueById = new Map(
    (revenue.data?.byTheater ?? []).map((row) => [row.theater.id, row.revenue]),
  );
  const halls = items.reduce((sum, theater) => sum + theater.hallCount, 0);
  const seats = items.reduce((sum, theater) => sum + theater.seatCount, 0);
  const openNow = items.filter((theater) => theater.status !== "draft" && theater.openState.isOpen).length;
  const hasNoTheaters = theaters.isSuccess && items.length === 0;

  return (
    <div className="flex flex-col gap-[22px] pb-16">
      <PageTitle
        eyebrow="Venues"
        title="Theaters & halls"
        aside={
          <Link href="/admin/theaters/new" className={primaryButton}>
            <Plus aria-hidden="true" className="size-[18px]" />
            Add theater
          </Link>
        }
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,190px),1fr))] gap-2.5">
        <StatCard label="Theaters" value={theaters.data ? String(items.length) : "—"} icon={Building2} />
        <StatCard label="Halls" value={theaters.data ? String(halls) : "—"} icon={Armchair} />
        <StatCard label="Seats" value={theaters.data ? formatCount(seats) : "—"} icon={Rows3} />
        <StatCard label="Open now" value={theaters.data ? String(openNow) : "—"} icon={Clock} />
      </div>

      {hasNoTheaters ? (
        <div className="flex flex-col items-start gap-3 border border-white/[0.07] bg-[#151311] p-8">
          <h2 className="font-admin-display text-3xl font-bold uppercase text-stone-100">
            No theaters yet
          </h2>
          <p className="text-sm text-stone-400">Add your first theater to start scheduling showtimes.</p>
          <Link href="/admin/theaters/new" className={primaryButton}>
            Add theater
          </Link>
        </div>
      ) : (
        <DataTable
          caption="Theaters"
          storageKey="admin-theaters"
          columns={theaterColumns({
            revenueById,
            hasRevenue: Boolean(revenue.data),
            onEdit: (theater) => router.push(`/admin/theaters/${theater.id}`),
            onDelete: setDeleting,
          })}
          rows={table.rows}
          total={table.total}
          pageCount={table.pageCount}
          state={table.state}
          onStateChange={table.setState}
          toolbar={{
            filters: [{ id: "status", label: "Status", options: statusOptions }],
            sortOptions,
          }}
          isLoading={table.isLoading}
          isFetching={table.isFetching}
          error={table.error}
          onRetry={table.refetch}
          getRowId={(theater) => String(theater.id)}
          emptyMessage="No theaters match these filters."
        />
      )}

      <DeleteTheaterDialog theater={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}

function DeleteTheaterDialog({
  theater,
  onClose,
}: {
  theater: TheaterListItem | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const isDraft = theater?.status === "draft";

  const done = (message: string) => {
    void queryClient.invalidateQueries({ queryKey: THEATERS_KEY });
    showToast({ title: "Done", message, variant: "success" });
    onClose();
  };
  const fail = (error: Error) =>
    showToast({ title: "Not changed", message: error.message, variant: "error" });

  const remove = useMutation({
    mutationFn: (id: number) => theatersApi.remove(id),
    onSuccess: () => done(`${theater?.name ?? "The theater"} was deleted.`),
    onError: (error) =>
      fail(
        error instanceof AdminApiError && error.code === "THEATER_NOT_DELETABLE"
          ? new Error("This theater has showtimes, so it can't be deleted. Pause ticket sales instead.")
          : error,
      ),
  });
  const pause = useMutation({
    mutationFn: (id: number) => theatersApi.update(id, { status: "sales_paused" }),
    onSuccess: () => done("Ticket sales paused. Existing bookings are unaffected."),
    onError: fail,
  });
  const pending = remove.isPending || pause.isPending;

  return (
    <Modal
      open={theater !== null}
      onClose={onClose}
      title={`Delete ${theater?.name ?? ""}?`}
      description={
        isDraft
          ? "This draft is hidden from customers. It will be removed permanently with its hours, contacts and photos."
          : "A published theater can't be deleted: it keeps its showtimes, bookings and history. Pause ticket sales to hide it from customers instead."
      }
      size="sm"
    >
      {theater && !isDraft && (
        <ul className="flex flex-col gap-2 text-sm text-stone-300">
          <li className="flex items-center gap-2.5">
            <Armchair aria-hidden="true" className="size-4 text-amber-300" />
            {theater.hallCount} halls · {formatCount(theater.seatCount)} seats
          </li>
          <li className="flex items-center gap-2.5">
            <CalendarDays aria-hidden="true" className="size-4 text-amber-300" />
            Existing tickets stay valid while sales are paused
          </li>
        </ul>
      )}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {theater && isDraft ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => remove.mutate(theater.id)}
            className="h-12 bg-rose-500 px-[18px] text-[15px] font-bold text-white hover:bg-rose-400 disabled:opacity-60"
          >
            {remove.isPending ? "Deleting…" : "Delete theater"}
          </button>
        ) : theater?.status === "active" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => pause.mutate(theater.id)}
            className={primaryButton}
          >
            {pause.isPending ? "Pausing…" : "Pause ticket sales instead"}
          </button>
        ) : (
          <span className="text-sm text-stone-400">Ticket sales are already paused.</span>
        )}
        {!isDraft && (
          <button
            type="button"
            disabled
            className="h-12 cursor-not-allowed bg-[#2a2420] px-[18px] text-[15px] font-bold text-stone-500"
          >
            Delete theater
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="ml-auto h-12 px-3 text-[15px] text-stone-400 hover:text-stone-100"
        >
          Cancel
        </button>
      </div>
    </Modal>
  );
}

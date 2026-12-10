"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarDays,
  CircleX,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Wallet,
  X,
  type LucideIcon,
} from "@/components/ui/icons";
import Link from "next/link";
import { useMemo } from "react";
import {
  DataTable,
  ExportMenu,
  useTableQuery,
  type SelectOption,
  type TableFilter,
} from "@/components/ui/data-table";
import { bookingsApi, searchableQ } from "@/lib/admin/bookings/api";
import type { BookingListItem } from "@/lib/admin/bookings/types";
import { theatersApi } from "@/lib/admin/theaters/api";
import { LoadingBlock, PageTitle, primaryButton } from "../theaters/theater-ui";
import {
  BOOKINGS_KEY,
  BookingStatusBadge,
  MethodIcon,
  PAYMENT_STATUS_CLASS,
  PAYMENT_STATUS_LABEL,
  cinemaDay,
  egp,
  hallShort,
  paymentLabel,
  seatsText,
  showDateTime,
} from "./booking-ui";

const BASE_FILTERS: TableFilter[] = [
  {
    id: "status",
    label: "Status",
    options: [
      { value: "confirmed", label: "Confirmed" },
      { value: "held", label: "Held" },
      { value: "completed", label: "Completed" },
      { value: "failed", label: "Failed" },
      { value: "abandoned", label: "Abandoned" },
      { value: "refunded", label: "Refunded" },
    ],
  },
  {
    id: "channel",
    label: "Channel",
    allLabel: "Online and box office",
    options: [
      { value: "online", label: "Online" },
      { value: "counter", label: "Box office" },
    ],
  },
  {
    id: "method",
    label: "Payment method",
    allLabel: "Any method",
    options: [
      { value: "card", label: "Card" },
      { value: "wallet", label: "Wallet" },
      { value: "cash", label: "Cash" },
      { value: "card_terminal", label: "Card terminal" },
    ],
  },
];

const SORTS: SelectOption[] = [
  { value: "createdAt", label: "Booked at" },
  { value: "startsAt", label: "Showtime" },
  { value: "total", label: "Total" },
  { value: "reference", label: "Booking no." },
  { value: "status", label: "Status" },
];

function customerOf(row: Pick<BookingListItem, "contact">) {
  return {
    name: row.contact.name ?? "Walk-in guest",
    email: row.contact.email ?? row.contact.phone ?? "No contact details",
  };
}

const iconLink =
  "inline-flex size-9 items-center justify-center border border-white/20 text-stone-100 hover:border-white/40";

const COLUMNS: ColumnDef<BookingListItem>[] = [
  {
    id: "booking",
    header: "Booking",
    meta: { sortKey: "reference", alwaysVisible: true },
    cell: ({ row }) => (
      <Link
        href={`/admin/bookings/${row.original.reference}`}
        className="font-mono text-[13px] font-semibold text-orange-400 hover:text-orange-300"
      >
        {row.original.reference}
      </Link>
    ),
  },
  {
    id: "customer",
    header: "Customer",
    cell: ({ row }) => {
      const customer = customerOf(row.original);
      return (
        <span className="flex max-w-56 min-w-0 flex-col gap-0.5">
          <span className="truncate font-semibold text-stone-100">{customer.name}</span>
          <span className="truncate text-xs text-stone-500">{customer.email}</span>
        </span>
      );
    },
  },
  {
    id: "movie",
    header: "Movie",
    meta: { className: "max-w-48 truncate" },
    cell: ({ row }) => row.original.showtime.movie.title,
  },
  {
    id: "showtime",
    header: "Showtime",
    meta: { sortKey: "startsAt" },
    cell: ({ row: { original: row } }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-stone-200">{showDateTime(row.showtime.startsAt)}</span>
        <span className="truncate text-xs text-stone-500">
          {row.showtime.theater.name.replace(/^Maqady\s+/, "")} {hallShort(row.showtime.hall.name)}
        </span>
      </span>
    ),
  },
  {
    id: "seats",
    header: "Seats",
    meta: { className: "font-mono text-[13px] text-stone-300" },
    cell: ({ row }) => seatsText(row.original.seatLabels),
  },
  {
    id: "total",
    header: "Total",
    meta: { sortKey: "total", className: "whitespace-nowrap font-mono text-[13px] font-semibold text-stone-100" },
    cell: ({ row }) => egp(row.original.total),
  },
  {
    id: "payment",
    header: "Payment",
    cell: ({ row: { original: row } }) => (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-1.5 truncate text-[13px] text-stone-300">
          {row.payment && <MethodIcon method={row.payment.method} />}
          {paymentLabel(row.payment)}
        </span>
        <span className={`text-xs font-semibold ${PAYMENT_STATUS_CLASS[row.paymentStatus]}`}>
          {PAYMENT_STATUS_LABEL[row.paymentStatus]}
        </span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    meta: { sortKey: "status" },
    cell: ({ row }) => <BookingStatusBadge status={row.original.status} />,
  },
  {
    id: "actions",
    header: "Actions",
    meta: { alwaysVisible: true },
    cell: ({ row: { original: row } }) => (
      <span className="flex gap-1.5">
        <Link href={`/admin/bookings/${row.reference}`} aria-label={`View ${row.reference}`} title="View" className={iconLink}>
          <Eye aria-hidden="true" className="size-4" />
        </Link>
        <Link
          href={`/admin/bookings/${row.reference}/edit`}
          aria-label={`Edit ${row.reference}`}
          title="Edit"
          className={iconLink}
        >
          <Pencil aria-hidden="true" className="size-4" />
        </Link>
      </span>
    ),
  },
];

export function BookingsList() {
  const table = useTableQuery({
    queryKey: [...BOOKINGS_KEY, "list"],
    fetchPage: bookingsApi.tablePage,
    initial: { sort: "createdAt", order: "desc" },
  });
  const summary = useQuery({ queryKey: [...BOOKINGS_KEY, "summary"], queryFn: bookingsApi.summary, refetchInterval: 60_000 });
  const theaters = useQuery({ queryKey: ["admin", "theaters"], queryFn: theatersApi.list });

  const { filters: active } = table.state;
  const status = active.status ?? "";
  // The summary cards pick a single cinema day; it travels with the filters as dateFrom = dateTo.
  const day = active.dateFrom && active.dateFrom === active.dateTo ? active.dateFrom : null;

  function setFilter(id: string, value: string) {
    table.setState({ ...table.state, filters: { ...table.state.filters, [id]: value } });
  }
  function setDay(next: string | null) {
    table.setState({ ...table.state, filters: { ...table.state.filters, dateFrom: next ?? "", dateTo: next ?? "" } });
  }

  const filters = useMemo<TableFilter[]>(
    () =>
      theaters.data?.length
        ? [
            ...BASE_FILTERS,
            {
              id: "theaterId",
              label: "Theater",
              allLabel: "All theaters",
              options: theaters.data.map((theater) => ({ value: String(theater.id), label: theater.name })),
            },
          ]
        : BASE_FILTERS,
    [theaters.data],
  );

  const s = summary.data;

  const cards: { label: string; value: string; sub: string; icon: LucideIcon; tone: string; on: boolean; pick: () => void }[] = s
    ? [
        {
          label: "Bookings today",
          value: s.todayBookings.toLocaleString("en-US"),
          sub: "Tap to filter",
          icon: CalendarDays,
          tone: "text-orange-400",
          on: day === s.cinemaDate,
          pick: () => setDay(day === s.cinemaDate ? null : s.cinemaDate),
        },
        {
          label: "Collected today",
          value: egp(s.collectedToday),
          sub: "Card, wallet and box office",
          icon: Wallet,
          tone: "text-emerald-300",
          on: false,
          pick: () => setDay(s.cinemaDate),
        },
        {
          label: "Failed payments",
          value: String(s.failedPaymentsToday),
          sub: "Today · seats released",
          icon: CircleX,
          tone: "text-rose-300",
          on: status === "failed",
          pick: () => setFilter("status", status === "failed" ? "" : "failed"),
        },
        {
          label: "Refunded",
          value: String(s.refundedLast7Days.bookingCount),
          sub: `${egp(s.refundedLast7Days.amount)} · last 7 days`,
          icon: RotateCcw,
          tone: "text-sky-200",
          on: status === "refunded",
          pick: () => setFilter("status", status === "refunded" ? "" : "refunded"),
        },
      ]
    : [];

  return (
    <div className="flex flex-col gap-5 pb-16">
      <PageTitle
        eyebrow="Operations"
        title="Bookings"
        aside={
          <Link href="/admin/bookings/new" className={primaryButton}>
            <Plus aria-hidden="true" className="size-[18px]" />
            New booking
          </Link>
        }
      />

      {summary.isPending ? (
        <LoadingBlock rows={1} />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-3">
          {cards.map(({ label, value, sub, icon: Icon, tone, on, pick }) => (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={pick}
              className={`flex min-w-0 flex-col gap-2 border bg-[#151311] px-3.5 py-3 sm:gap-2.5 sm:px-[18px] sm:py-4 text-left transition-colors ${
                on ? "border-orange-500/70" : "border-white/[0.07] hover:border-white/20"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-stone-400 sm:text-xs">
                <Icon aria-hidden="true" className={`size-[15px] ${tone}`} />
                {label}
              </span>
              <span className="font-admin-display truncate text-[24px] font-bold sm:text-[36px] leading-none text-stone-100">{value}</span>
              <span className="truncate font-mono text-[11px] text-stone-400 sm:text-xs">{sub}</span>
            </button>
          ))}
        </div>
      )}

      {day && (
        <p className="flex items-center gap-2 text-[13px] text-stone-300">
          Showing bookings made on <span className="font-semibold text-stone-100">{cinemaDay(day)}</span>
          <button
            type="button"
            onClick={() => setDay(null)}
            className="inline-flex h-8 items-center gap-1 border border-white/20 px-2 text-xs text-stone-300 hover:border-white/40"
          >
            <X aria-hidden="true" className="size-3.5" />
            Any day
          </button>
        </p>
      )}

      <DataTable
        caption="Bookings"
        storageKey="admin-bookings"
        columns={COLUMNS}
        rows={table.rows}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={table.setState}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        getRowId={(row) => row.reference}
        emptyMessage="No bookings match these filters."
        toolbar={{
          search: { placeholder: "Booking no., name, email, phone" },
          filters,
          sortOptions: SORTS,
          actions: (
            <ExportMenu
              path="exports/bookings.csv"
              params={{ ...table.requestState.filters, q: searchableQ(table.requestState.q) }}
              fallbackFileName="maqady-bookings.csv"
              periodNote="booking date"
            />
          ),
        }}
      />
    </div>
  );
}

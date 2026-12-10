"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CircleX,
  CreditCard,
  Download,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Store,
  Wallet,
  type LucideIcon,
} from "@/components/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { bookingsApi, exportUrl, type BookingFilters } from "@/lib/admin/bookings/api";
import type { BookingListItem, BookingStatus } from "@/lib/admin/bookings/types";
import { ErrorBlock, LoadingBlock, PageTitle, ghostButton, primaryButton } from "../theaters/theater-ui";
import {
  BOOKINGS_KEY,
  BookingStatusBadge,
  MethodIcon,
  PAYMENT_STATUS_CLASS,
  PAYMENT_STATUS_LABEL,
  egp,
  hallShort,
  paymentLabel,
  seatsText,
  showDateTime,
} from "./booking-ui";

const STATUS_FILTERS: { value: BookingStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "held", label: "Held" },
  { value: "completed", label: "Completed" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

type MethodFilter = "all" | "card" | "wallet" | "counter";
const METHOD_FILTERS: { value: MethodFilter; label: string; icon?: LucideIcon }[] = [
  { value: "all", label: "Any method" },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "wallet", label: "Wallet", icon: Smartphone },
  { value: "counter", label: "Box office", icon: Store },
];

const chip = (on: boolean) =>
  `inline-flex h-10 items-center gap-2 whitespace-nowrap border px-3.5 text-[13px] font-semibold transition-colors ${
    on ? "border-stone-100 bg-stone-100 text-[#0d0b0a]" : "border-white/[0.16] text-stone-300 hover:border-white/40"
  }`;

export function BookingsList() {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [method, setMethod] = useState<MethodFilter>("all");
  const [day, setDay] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim().length >= 2 ? typed.trim() : ""), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const filters: BookingFilters = {
    q,
    status: status === "all" ? undefined : status,
    method: method === "card" || method === "wallet" ? method : undefined,
    channel: method === "counter" ? "counter" : undefined,
    dateFrom: day ?? undefined,
    dateTo: day ?? undefined,
  };

  const summary = useQuery({ queryKey: [...BOOKINGS_KEY, "summary"], queryFn: bookingsApi.summary, refetchInterval: 60_000 });
  const list = useInfiniteQuery({
    queryKey: [...BOOKINGS_KEY, "list", filters],
    queryFn: ({ pageParam }) => bookingsApi.list(filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
  });
  const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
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
          pick: () => setStatus(status === "failed" ? "all" : "failed"),
        },
        {
          label: "Refunded",
          value: String(s.refundedLast7Days.bookingCount),
          sub: `${egp(s.refundedLast7Days.amount)} · last 7 days`,
          icon: RotateCcw,
          tone: "text-sky-200",
          on: status === "refunded",
          pick: () => setStatus(status === "refunded" ? "all" : "refunded"),
        },
      ]
    : [];

  return (
    <div className="flex flex-col gap-5 pb-16">
      <PageTitle
        eyebrow="Operations"
        title="Bookings"
        aside={
          <div className="flex gap-2">
            <ExportButton filters={filters} />
            <Link href="/admin/bookings/new" className={primaryButton}>
              <Plus aria-hidden="true" className="size-[18px]" />
              New booking
            </Link>
          </div>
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

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex h-11 min-w-[min(100%,320px)] flex-1 items-center gap-2.5 border border-white/[0.16] bg-[#120f0d] px-3.5 text-stone-400 focus-within:border-orange-500/70">
          <Search aria-hidden="true" className="size-4" />
          <input
            aria-label="Search bookings"
            placeholder="Booking no., name, email, phone"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="w-full min-w-0 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
          />
        </label>
        <div role="radiogroup" aria-label="Status" className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={status === value}
              onClick={() => setStatus(value)}
              className={chip(status === value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Payment method" className="flex flex-wrap gap-1.5">
          {METHOD_FILTERS.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={method === value}
              onClick={() => setMethod(value)}
              className={chip(method === value)}
            >
              {Icon && <Icon aria-hidden="true" className="size-3.5" />}
              {label}
            </button>
          ))}
        </div>
      </div>

      {list.isPending ? (
        <LoadingBlock rows={8} />
      ) : list.isError ? (
        <ErrorBlock message={list.error.message} onRetry={() => void list.refetch()} />
      ) : rows.length === 0 ? (
        <div className="border border-white/[0.07] bg-[#151311] px-5 py-10 text-center text-sm text-stone-400">
          No bookings match these filters.
        </div>
      ) : (
        <>
          <BookingsTable rows={rows} onOpen={(reference) => router.push(`/admin/bookings/${reference}`)} />
          <BookingCards rows={rows} />
        </>
      )}

      {!list.isPending && !list.isError && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-stone-400">
            Showing {rows.length} of {new Intl.NumberFormat("en-US").format(total)} bookings
          </span>
          {list.hasNextPage && (
            <button
              type="button"
              onClick={() => void list.fetchNextPage()}
              disabled={list.isFetchingNextPage}
              className={ghostButton}
            >
              {list.isFetchingNextPage ? "Loading…" : "Show more"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function customerOf(row: Pick<BookingListItem, "contact">) {
  return {
    name: row.contact.name ?? "Walk-in guest",
    email: row.contact.email ?? row.contact.phone ?? "No contact details",
  };
}

const GRID =
  "grid grid-cols-[118px_minmax(170px,1.3fr)_minmax(130px,1fr)_minmax(150px,1fr)_88px_100px_minmax(150px,1fr)_118px_84px] items-center gap-3";

function BookingsTable({ rows, onOpen }: { rows: BookingListItem[]; onOpen: (reference: string) => void }) {
  return (
    <div className="hidden overflow-x-auto border border-white/[0.07] md:block">
      <div role="table" aria-label="Bookings" className="min-w-[1180px]">
        <div
          role="row"
          className={`${GRID} bg-[#151311] px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.06em] text-stone-500`}
        >
          {["BOOKING", "CUSTOMER", "MOVIE", "SHOWTIME", "SEATS", "TOTAL", "PAYMENT", "STATUS", "ACTIONS"].map((label) => (
            <span key={label} role="columnheader">
              {label}
            </span>
          ))}
        </div>
        {rows.map((row) => {
          const customer = customerOf(row);
          return (
            <div
              key={row.reference}
              role="row"
              className={`${GRID} border-t border-white/[0.07] px-4 py-3 text-sm transition-colors hover:bg-white/[0.03]`}
            >
              <span role="cell">
                <button
                  type="button"
                  onClick={() => onOpen(row.reference)}
                  className="font-mono text-[13px] font-semibold text-orange-400 hover:text-orange-300"
                >
                  {row.reference}
                </button>
              </span>
              <span role="cell" className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate font-semibold text-stone-100">{customer.name}</span>
                <span className="truncate text-xs text-stone-500">{customer.email}</span>
              </span>
              <span role="cell" className="truncate text-stone-200">
                {row.showtime.movie.title}
              </span>
              <span role="cell" className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-stone-200">{showDateTime(row.showtime.startsAt)}</span>
                <span className="truncate text-xs text-stone-500">
                  {row.showtime.theater.name.replace(/^Maqady\s+/, "")} {hallShort(row.showtime.hall.name)}
                </span>
              </span>
              <span role="cell" className="truncate font-mono text-[13px] text-stone-300">
                {seatsText(row.seatLabels)}
              </span>
              <span role="cell" className="font-mono text-[13px] font-semibold text-stone-100">
                {egp(row.total)}
              </span>
              <span role="cell" className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-1.5 truncate text-[13px] text-stone-300">
                  {row.payment && <MethodIcon method={row.payment.method} />}
                  {paymentLabel(row.payment)}
                </span>
                <span className={`text-xs font-semibold ${PAYMENT_STATUS_CLASS[row.paymentStatus]}`}>
                  {PAYMENT_STATUS_LABEL[row.paymentStatus]}
                </span>
              </span>
              <span role="cell">
                <BookingStatusBadge status={row.status} />
              </span>
              <span role="cell" className="flex gap-1.5">
                <Link
                  href={`/admin/bookings/${row.reference}`}
                  aria-label={`View ${row.reference}`}
                  title="View"
                  className="inline-flex size-9 items-center justify-center border border-white/20 text-stone-100 hover:border-white/40"
                >
                  <Eye aria-hidden="true" className="size-4" />
                </Link>
                <Link
                  href={`/admin/bookings/${row.reference}/edit`}
                  aria-label={`Edit ${row.reference}`}
                  title="Edit"
                  className="inline-flex size-9 items-center justify-center border border-white/20 text-stone-100 hover:border-white/40"
                >
                  <Pencil aria-hidden="true" className="size-4" />
                </Link>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BookingCards({ rows }: { rows: BookingListItem[] }) {
  return (
    <div className="flex flex-col gap-2.5 md:hidden">
      {rows.map((row) => {
        const customer = customerOf(row);
        return (
          <Link
            key={row.reference}
            href={`/admin/bookings/${row.reference}`}
            className="flex flex-col gap-2 border border-white/[0.07] bg-[#151311] p-4"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-orange-400">{row.reference}</span>
              <BookingStatusBadge status={row.status} />
            </span>
            <span className="text-base font-semibold text-stone-100">{row.showtime.movie.title}</span>
            <span className="text-[13px] text-stone-400">
              {showDateTime(row.showtime.startsAt)} · {row.showtime.theater.name.replace(/^Maqady\s+/, "")}{" "}
              {hallShort(row.showtime.hall.name)} · {seatsText(row.seatLabels)}
            </span>
            <span className="flex items-center justify-between gap-2 text-[13px]">
              <span className="flex items-center gap-1.5 text-stone-300">
                {row.payment && <MethodIcon method={row.payment.method} />}
                {paymentLabel(row.payment)} ·{" "}
                <span className={PAYMENT_STATUS_CLASS[row.paymentStatus]}>{PAYMENT_STATUS_LABEL[row.paymentStatus]}</span>
              </span>
              <span className="font-mono font-semibold text-stone-100">{egp(row.total)}</span>
            </span>
            <span className="truncate text-xs text-stone-500">
              {customer.name} · {customer.email}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

/** Fetches the CSV for the current filters, then saves it; the button shows the wait, a failure a toast. */
function ExportButton({ filters }: { filters: BookingFilters }) {
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch(exportUrl(filters), { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) {
        const payload: unknown = await response.json().catch(() => null);
        const message =
          typeof payload === "object" && payload !== null && "message" in payload && typeof payload.message === "string"
            ? payload.message
            : "We couldn't prepare the export. Please try again.";
        throw new Error(message);
      }
      const blob = await response.blob();
      const named = /filename="?([^";]+)"?/i.exec(response.headers.get("content-disposition") ?? "")?.[1];
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = named ?? "maqady-bookings.csv";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      showToast({ variant: "success", title: "Export downloaded", message: link.download });
    } catch (error) {
      showToast({
        variant: "error",
        title: "Export failed",
        message: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      aria-busy={busy}
      className={`${ghostButton} h-12 px-4 text-sm disabled:cursor-wait disabled:opacity-70`}
    >
      {busy ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      ) : (
        <Download aria-hidden="true" className="size-4" />
      )}
      {busy ? "Preparing export…" : "Export"}
    </button>
  );
}

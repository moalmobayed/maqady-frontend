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
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { AdminApiError, theatersApi } from "@/lib/admin/theaters/api";
import type { TheaterListItem } from "@/lib/admin/theaters/types";
import {
  ErrorBlock,
  LoadingBlock,
  PageTitle,
  StatCard,
  TheaterStatusBadge,
  dangerIconButton,
  egp,
  formatCount,
  hoursText,
  iconButton,
  primaryButton,
} from "./theater-ui";

export const THEATERS_KEY = ["admin", "theaters"] as const;
const GRID =
  "grid grid-cols-[minmax(230px,1.6fr)_52px_64px_128px_136px_124px_108px_84px] gap-3";

export function TheatersList() {
  const router = useRouter();
  const theaters = useQuery({ queryKey: THEATERS_KEY, queryFn: theatersApi.list });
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

      {theaters.isPending ? (
        <LoadingBlock rows={6} />
      ) : theaters.isError ? (
        <ErrorBlock message={theaters.error.message} onRetry={() => void theaters.refetch()} />
      ) : items.length === 0 ? (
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
        <div className="overflow-x-auto border border-white/[0.07]">
          <div role="table" aria-label="Theaters" className="min-w-[1000px]">
            <div
              role="row"
              className={`${GRID} bg-[#151311] px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.06em] text-stone-500`}
            >
              <span role="columnheader">THEATER</span>
              <span role="columnheader">HALLS</span>
              <span role="columnheader">SEATS</span>
              <span role="columnheader">TODAY</span>
              <span role="columnheader">BOX OFFICE</span>
              <span role="columnheader">REVENUE · 30D</span>
              <span role="columnheader">STATUS</span>
              <span role="columnheader" className="text-right">
                ACTIONS
              </span>
            </div>
            {items.map((theater) => {
              const href = `/admin/theaters/${theater.id}`;
              const open = theater.status !== "draft" && theater.openState.isOpen;
              return (
                <div
                  key={theater.id}
                  role="row"
                  className={`${GRID} items-center border-t border-white/[0.07] px-4 py-3 text-sm`}
                >
                  <Link href={href} role="cell" className="flex min-w-0 items-center gap-3 text-stone-100">
                    <span
                      aria-hidden="true"
                      className="h-11 w-16 shrink-0 bg-[#2a2420] bg-cover bg-center"
                      style={theater.cover ? { backgroundImage: `url("${theater.cover.url}")` } : undefined}
                    />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="text-[15px] font-bold">{theater.name}</span>
                      <span className="truncate text-xs text-stone-400">
                        {theater.district} · {theater.address}
                      </span>
                    </span>
                  </Link>
                  <span role="cell" className="font-mono">{theater.hallCount}</span>
                  <span role="cell" className="font-mono">{formatCount(theater.seatCount)}</span>
                  <span role="cell" className="flex items-center gap-2 font-mono text-[13px] text-stone-300">
                    <span
                      aria-label={open ? "Open now" : "Closed now"}
                      className={`size-2 rounded-full ${open ? "bg-emerald-400" : "bg-stone-500"}`}
                    />
                    {hoursText(theater.today)}
                  </span>
                  <span role="cell" className="truncate font-mono text-[13px] text-stone-300">
                    {theater.mainPhone?.number ?? "—"}
                  </span>
                  <span role="cell" className="font-mono text-[13px] font-semibold">
                    {revenue.data ? egp(revenueById.get(theater.id) ?? { amount: 0, currency: "EGP" }) : "—"}
                  </span>
                  <span role="cell">
                    <TheaterStatusBadge status={theater.status} />
                  </span>
                  <span role="cell" className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => router.push(href)}
                      aria-label={`Edit ${theater.name}`}
                      className={iconButton}
                    >
                      <Pencil aria-hidden="true" className="size-[15px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(theater)}
                      aria-label={`Delete ${theater.name}`}
                      className={dangerIconButton}
                    >
                      <Trash2 aria-hidden="true" className="size-[15px]" />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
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

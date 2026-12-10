"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Grid3x3, Plus, RotateCcw, Trash2 } from "@/components/ui/icons";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { AdminApiError, hallsApi } from "@/lib/admin/theaters/api";
import { HALL_FORMATS, type Hall, type HallFormat, type Theater } from "@/lib/admin/theaters/types";
import { theaterKey } from "./theater-detail";
import { hallsKey } from "./theater-overview-tab";
import {
  ErrorBlock,
  FORMAT_LABELS,
  HallStatusBadge,
  LoadingBlock,
  dangerIconButton,
  formatCount,
  ghostButton,
  primaryButton,
} from "./theater-ui";
import { THEATERS_KEY } from "./theaters-list";

const GRID = "grid grid-cols-[120px_minmax(150px,1fr)_90px_110px_100px_minmax(260px,auto)] gap-3.5";
const HALL_NAME_ORDER = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** The next free "Hall N" name. */
export function nextHallName(halls: readonly Pick<Hall, "name">[]): string {
  const taken = new Set(halls.map((hall) => hall.name.trim().toLowerCase()));
  let number = halls.length + 1;
  while (taken.has(`hall ${number}`)) number += 1;
  return `Hall ${number}`;
}

function refusal(error: Error): string {
  if (error instanceof AdminApiError) {
    if (error.code === "HALL_NOT_DELETABLE" || error.code === "HALL_NOT_RETIRABLE") {
      return "This hall has showtimes, so it can't be changed that way. Move or cancel them first.";
    }
  }
  return error.message;
}

export function TheaterHallsTab({ theater }: { theater: Theater }) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const halls = useQuery({ queryKey: hallsKey(theater.id), queryFn: () => hallsApi.ofTheater(theater.id) });
  const [reactivating, setReactivating] = useState<Hall | null>(null);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: hallsKey(theater.id) });
    void queryClient.invalidateQueries({ queryKey: theaterKey(theater.id) });
    void queryClient.invalidateQueries({ queryKey: THEATERS_KEY });
  };
  const onError = (error: Error) => showToast({ title: "Not changed", message: refusal(error), variant: "error" });

  const add = useMutation({
    mutationFn: () => hallsApi.create(theater.id, nextHallName(halls.data ?? [])),
    onSuccess: (hall) => {
      refresh();
      showToast({
        title: "Hall added",
        message: `${hall.name} added as a draft (12 rows × 16 seats). Set up its layout next.`,
        variant: "success",
      });
    },
    onError,
  });
  const update = useMutation({
    mutationFn: ({ id, fields }: { id: number; fields: { status?: Hall["status"]; format?: HallFormat } }) =>
      hallsApi.update(id, fields),
    onSuccess: (hall) => {
      refresh();
      showToast({ title: "Saved", message: `${hall.name} saved.`, variant: "success" });
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (hall: Hall) => hallsApi.remove(hall.id),
    onSuccess: (_, hall) => {
      refresh();
      showToast({ title: "Deleted", message: `${hall.name} was deleted.`, variant: "success" });
    },
    onError,
  });
  const reactivate = useMutation({
    mutationFn: (hall: Hall) => hallsApi.update(hall.id, { status: "active" }),
    onSuccess: (hall) => {
      refresh();
      setReactivating(null);
      showToast({ title: "Reactivated", message: `${hall.name} is in use again.`, variant: "success" });
    },
  });
  const closeReactivate = () => {
    setReactivating(null);
    reactivate.reset();
  };
  const busy = add.isPending || update.isPending || remove.isPending || reactivate.isPending;

  if (halls.isPending) return <LoadingBlock rows={6} />;
  if (halls.isError) return <ErrorBlock message={halls.error.message} onRetry={() => void halls.refetch()} />;
  const rows = [...halls.data].sort((a, b) => HALL_NAME_ORDER.compare(a.name, b.name));

  return (
    <>
      <div className="flex justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={() => add.mutate()}
          className="inline-flex h-11 items-center gap-2 bg-orange-600 px-4 text-sm font-bold text-[#0d0b0a] hover:bg-orange-500 disabled:opacity-60"
        >
          <Plus aria-hidden="true" className="size-4" />
          {add.isPending ? "Adding…" : "Add hall"}
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="border border-white/[0.07] bg-[#151311] p-6 text-sm text-stone-400">
          No halls yet. Add one to start scheduling showtimes.
        </p>
      ) : (
        <div className="overflow-x-auto border border-white/[0.07]">
          <div role="table" aria-label="Halls" className="min-w-[900px]">
            <div
              role="row"
              className={`${GRID} bg-[#151311] px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.06em] text-stone-500`}
            >
              <span role="columnheader">HALL</span>
              <span role="columnheader">FORMAT</span>
              <span role="columnheader">SEATS</span>
              <span role="columnheader">LAYOUT</span>
              <span role="columnheader">STATUS</span>
              <span role="columnheader" className="text-right">
                ACTIONS
              </span>
            </div>
            {rows.map((hall) => {
              const retired = hall.status === "retired";
              return (
                <div
                  key={hall.id}
                  role="row"
                  className={`${GRID} items-center border-t border-white/[0.07] px-4 py-3 text-sm`}
                >
                  <span role="cell" className="font-bold text-stone-100">
                    {hall.name}
                  </span>
                  <span role="cell">
                    <select
                      aria-label={`${hall.name} format`}
                      value={hall.format}
                      disabled={busy || retired}
                      onChange={(event) =>
                        update.mutate({ id: hall.id, fields: { format: event.target.value as HallFormat } })
                      }
                      className="h-9 border border-white/[0.16] bg-[#120f0d] px-2 text-sm text-stone-200 disabled:opacity-60"
                    >
                      {HALL_FORMATS.map((format) => (
                        <option key={format} value={format}>
                          {FORMAT_LABELS[format]}
                        </option>
                      ))}
                    </select>
                  </span>
                  <span role="cell" className="font-mono">
                    {formatCount(hall.seatCount)}
                  </span>
                  <span role="cell" className="font-mono text-stone-400">
                    {hall.rowCount} × {hall.seatsPerRow}
                  </span>
                  <span role="cell">
                    <HallStatusBadge status={hall.status} />
                  </span>
                  <span role="cell" className="flex justify-end gap-1.5">
                    {hall.status === "draft" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => update.mutate({ id: hall.id, fields: { status: "active" } })}
                        className={ghostButton}
                      >
                        Put in use
                      </button>
                    )}
                    {hall.status === "active" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => update.mutate({ id: hall.id, fields: { status: "retired" } })}
                        className={ghostButton}
                      >
                        Retire
                      </button>
                    )}
                    {retired && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          reactivate.reset();
                          setReactivating(hall);
                        }}
                        className={ghostButton}
                      >
                        <RotateCcw aria-hidden="true" className="size-[15px]" />
                        Reactivate
                      </button>
                    )}
                    {!retired && (
                      <Link href={`/admin/theaters/${theater.id}/halls/${hall.id}`} className={ghostButton}>
                        <Grid3x3 aria-hidden="true" className="size-[15px]" />
                        Edit layout
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={busy || !hall.deletable}
                      title={hall.deletable ? undefined : "A hall with showtimes can't be deleted"}
                      onClick={() => remove.mutate(hall)}
                      aria-label={`Delete ${hall.name}`}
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
      <Modal
        open={reactivating !== null}
        onClose={closeReactivate}
        title={`Reactivate ${reactivating?.name ?? ""}?`}
        description="The hall goes back in use: its layout can be edited and new showtimes can be scheduled in it."
        size="sm"
        variant="admin"
      >
        {reactivate.isError && (
          <p role="alert" className="border-l-2 border-rose-500 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200">
            {refusal(reactivate.error)}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={reactivate.isPending || reactivating === null}
            onClick={() => reactivating && reactivate.mutate(reactivating)}
            className={primaryButton}
          >
            {reactivate.isPending ? "Reactivating…" : "Reactivate hall"}
          </button>
          <button
            type="button"
            onClick={closeReactivate}
            className="ml-auto h-12 px-3 text-[15px] text-stone-400 hover:text-stone-100"
          >
            Cancel
          </button>
        </div>
      </Modal>
    </>
  );
}

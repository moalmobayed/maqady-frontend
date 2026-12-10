"use client";

import { clock12 } from "@/lib/clock";
import { Film, X } from "@/components/ui/icons";
import { useEffect, useId, useRef, useState } from "react";
import type {
  AdminShowtimeCancellationPreview,
  AdminShowtimeDetail,
} from "@/lib/admin/showtimes/types";
import {
  formatDemoDate,
  type AdminShowtime,
} from "@/lib/admin/showtimes/demo-data";

function ShowtimeMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/[0.08] bg-[#1d1916] p-3">
      <dt className="text-[9px] font-medium uppercase tracking-[0.12em] text-stone-400">
        {label}
      </dt>
      <dd className="mt-1 font-admin-display text-xl font-semibold text-stone-100">
        {value}
      </dd>
    </div>
  );
}

export function AdminShowtimeDetailDrawer({
  showtime,
  date,
  theater,
  onClose,
}: {
  showtime: AdminShowtime | null;
  date: string;
  theater: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const priceRequestRef = useRef<{ signature: string; key: string } | null>(
    null,
  );
  const [detail, setDetail] = useState<AdminShowtimeDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [prices, setPrices] = useState({
    front: "",
    middle: "",
    back: "",
  });
  const [savingPrices, setSavingPrices] = useState(false);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [priceSaved, setPriceSaved] = useState(false);
  const [cancellationPreviewState, setCancellationPreviewState] = useState<
    | { id: string; data: AdminShowtimeCancellationPreview }
    | { id: string; error: string }
    | null
  >(null);
  const seatsSold = showtime?.seatsSold ?? 0;
  const seatCapacity = showtime?.seatCapacity ?? 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (showtime && !dialog.open) {
      dialog.showModal();
    } else if (!showtime && dialog.open) {
      dialog.close();
    }
  }, [showtime]);

  useEffect(() => {
    if (!showtime) return;
    const controller = new AbortController();
    fetch(
      `/api/admin/showtimes/${encodeURIComponent(showtime.id)}/cancellation-preview`,
      { cache: "no-store", signal: controller.signal },
    )
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(
            payload.message ?? "Couldn't load cancellation impact.",
          );
        }
        setCancellationPreviewState({
          id: showtime.id,
          data: payload as AdminShowtimeCancellationPreview,
        });
      })
      .catch((caught: unknown) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setCancellationPreviewState({
          id: showtime.id,
          error:
            caught instanceof Error
              ? caught.message
              : "Couldn't load cancellation impact.",
        });
      });
    return () => controller.abort();
  }, [showtime]);

  useEffect(() => {
    if (!showtime) return;
    const controller = new AbortController();
    fetch(`/api/admin/showtimes/${encodeURIComponent(showtime.id)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.message ?? "Couldn't load showtime details.");
        }
        setDetail(payload as AdminShowtimeDetail);
        setPrices({
          front: String(payload.prices.front.amount / 100),
          middle: String(payload.prices.middle.amount / 100),
          back: String(payload.prices.back.amount / 100),
        });
        setDetailError(null);
      })
      .catch((caught: unknown) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setDetail(null);
        setDetailError(
          caught instanceof Error
            ? caught.message
            : "Couldn't load showtime details.",
        );
      });
    return () => controller.abort();
  }, [showtime]);

  const displayedMoviePoster =
    detail?.movie.poster?.variants.find((variant) => variant.name === "medium") ??
    detail?.movie.poster?.variants[0];
  const revenue = detail?.revenue;
  const canEditPrices = Boolean(
    detail && !detail.hasStarted && !detail.hasEnded,
  );
  const currentCancellationPreviewState =
    showtime && cancellationPreviewState?.id === showtime.id
      ? cancellationPreviewState
      : null;
  const cancellationPreview =
    currentCancellationPreviewState &&
    "data" in currentCancellationPreviewState
      ? currentCancellationPreviewState.data
      : null;
  const cancellationPreviewError =
    currentCancellationPreviewState &&
    "error" in currentCancellationPreviewState
      ? currentCancellationPreviewState.error
      : null;
  const cancellationPreviewLoading =
    Boolean(showtime) && !currentCancellationPreviewState;

  async function savePrices() {
    if (!showtime) return;
    if (!canEditPrices) {
      setPriceError("Prices cannot be changed after a showtime has started.");
      return;
    }
    setSavingPrices(true);
    setPriceError(null);
    setPriceSaved(false);
    const toMinorUnits = (value: string) =>
      Math.round((Number(value) || 0) * 100);
    const requestBody = {
      prices: {
        front: { amount: toMinorUnits(prices.front), currency: "EGP" },
        middle: { amount: toMinorUnits(prices.middle), currency: "EGP" },
        back: { amount: toMinorUnits(prices.back), currency: "EGP" },
      },
    };
    const signature = `${showtime.id}:${JSON.stringify(requestBody)}`;
    if (priceRequestRef.current?.signature !== signature) {
      priceRequestRef.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }
    try {
      const response = await fetch(
        `/api/admin/showtimes/${encodeURIComponent(showtime.id)}`,
        {
          method: "PATCH",
          cache: "no-store",
          headers: {
            "content-type": "application/json",
            "Idempotency-Key": priceRequestRef.current.key,
          },
          body: JSON.stringify(requestBody),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          throw new Error(
            detail?.hasStarted || detail?.hasEnded
              ? "This showtime has already started or ended and can no longer be updated."
              : "The update conflicts with the latest showtime state. Refresh the details before trying again.",
          );
        }
        throw new Error(payload.message ?? "Couldn't update showtime prices.");
      }
      setDetail((current) =>
        current
          ? {
              ...current,
              prices: payload.prices,
              fromPrice: payload.fromPrice,
              updatedAt: payload.updatedAt,
            }
          : current,
      );
      setPriceSaved(true);
      priceRequestRef.current = null;
    } catch (caught) {
      setPriceError(
        caught instanceof Error
          ? caught.message
          : "Couldn't update showtime prices.",
      );
    } finally {
      setSavingPrices(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh w-full max-h-none max-w-none border-y-0 border-r-0 border-l border-white/[0.12] bg-[#171412] p-0 text-stone-100 shadow-2xl backdrop:bg-black/65 sm:w-[380px]"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {showtime && (
        <div className="flex h-full flex-col overflow-y-auto">
          <header className="flex items-start justify-between gap-4 border-b border-white/[0.08] p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center overflow-hidden border border-white/[0.08] bg-[#211b17] text-orange-300"
              >
                {displayedMoviePoster ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={displayedMoviePoster.url}
                    alt={detail?.movie.poster?.alt ?? ""}
                    className="size-full object-cover"
                  />
                ) : (
                  <Film className="size-5" />
                )}
              </div>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-admin-display text-2xl font-semibold uppercase leading-tight tracking-wide text-stone-100"
                >
                  {showtime.movie}
                </h2>
                <p className="mt-1 text-[10px] leading-4 text-stone-400">
                  Maqady {theater} · {showtime.hall} ·{" "}
                  {formatDemoDate(date, {
                    weekday: "short",
                    day: "2-digit",
                    month: "short",
                  })}
                  {" · "}
                  {clock12(showtime.startsAt)}–{clock12(showtime.endsAt)}
                </p>
              </div>
            </div>
            <button
              type="button"
              autoFocus
              aria-label="Close showtime details"
              onClick={onClose}
              className="inline-flex size-9 shrink-0 items-center justify-center border border-white/[0.14] text-stone-300 hover:border-white/30 hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </header>

          <div className="space-y-5 p-5">
            <dl className="grid grid-cols-2 gap-2">
              <ShowtimeMetric
                label="Seats sold"
                value={`${seatsSold} / ${seatCapacity}`}
              />
              <ShowtimeMetric
                label="Occupancy"
                value={`${showtime.soldPercent}%`}
              />
              <ShowtimeMetric
                label="Revenue"
                value={
                  revenue
                    ? `${revenue.amount.toLocaleString("en-US")} ${revenue.currency}`
                    : "—"
                }
              />
              <ShowtimeMetric
                label="Bookings"
                value={detail ? String(detail.bookingCount) : "—"}
              />
            </dl>

            {detailError && (
              <p role="alert" className="border border-red-500/25 bg-red-500/[0.06] p-3 text-[11px] text-red-200">
                {detailError}
              </p>
            )}

            <div className="border border-white/[0.08] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-300">
                Showtime
              </p>
              <p className="mt-2 text-sm text-stone-100">
                {clock12(showtime.startsAt)}–{clock12(showtime.endsAt)}
              </p>
              <p className="mt-1 text-xs text-stone-400">
                {showtime.hall} · {seatCapacity} seats ·{" "}
                {showtime.runtimeMinutes} min runtime · 20 min cleaning
              </p>
              {detail && (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.08] pt-3 text-[10px] text-stone-400">
                  <span>Status: <b className="text-stone-200">{detail.status}</b></span>
                  <span>Format: <b className="text-stone-200">{detail.hall.format}</b></span>
                  <span>Movable: <b className="text-stone-200">{detail.movable ? "Yes" : "No"}</b></span>
                  <span>Cancellable: <b className="text-stone-200">{detail.cancellable ? "Yes" : "No"}</b></span>
                </div>
              )}
            </div>

            {detail && (
              <div className="border border-white/[0.08] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-300">
                  Zone prices
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(["front", "middle", "back"] as const).map((zone) => (
                    <label key={zone} className="block">
                      <span className="mb-1 block text-[10px] capitalize text-stone-400">
                        {zone}
                      </span>
                      <div className="flex items-center border border-white/[0.1] px-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          disabled={!canEditPrices}
                          aria-label={`${zone} ticket price in EGP`}
                          value={prices[zone]}
                          onChange={(event) => {
                            setPrices((current) => ({
                              ...current,
                              [zone]: event.target.value,
                            }));
                            setPriceSaved(false);
                          }}
                          className="min-w-0 flex-1 bg-transparent py-2 font-mono text-xs text-stone-100 outline-none disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        <span className="text-[9px] text-stone-500">EGP</span>
                      </div>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={savingPrices || !canEditPrices}
                  onClick={() => void savePrices()}
                  className="mt-3 min-h-9 w-full border border-[#f2601e] bg-[#f2601e] text-xs font-bold text-[#0d0b0a] hover:bg-[#ff7a3d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingPrices
                    ? "Saving..."
                    : canEditPrices
                      ? "Save prices"
                      : "Price editing unavailable"}
                </button>
                {!canEditPrices && (
                  <p className="mt-2 text-[10px] leading-4 text-stone-400">
                    Prices cannot be changed after a showtime has started.
                  </p>
                )}
                {priceError && (
                  <p role="alert" className="mt-2 text-[11px] text-red-200">
                    {priceError}
                  </p>
                )}
                {priceSaved && (
                  <p role="status" className="mt-2 text-[11px] text-emerald-200">
                    Prices updated.
                  </p>
                )}
              </div>
            )}

            <section
              aria-labelledby="cancellation-preview-title"
              className="border border-white/[0.08] p-3"
            >
              <h3
                id="cancellation-preview-title"
                className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-300"
              >
                Cancellation impact
              </h3>
              {cancellationPreviewLoading && (
                <p role="status" className="mt-3 text-xs text-stone-400">
                  Loading cancellation preview...
                </p>
              )}
              {cancellationPreviewError && (
                <p role="alert" className="mt-3 text-xs text-red-200">
                  {cancellationPreviewError}
                </p>
              )}
              {cancellationPreview && (
                <>
                  <p
                    className={`mt-3 border-l-2 px-2 py-1.5 text-xs ${
                      cancellationPreview.cancellable
                        ? "border-emerald-400 bg-emerald-400/[0.06] text-emerald-200"
                        : "border-rose-400 bg-rose-400/[0.06] text-rose-200"
                    }`}
                  >
                    {cancellationPreview.cancellable
                      ? "This showtime can be cancelled."
                      : "This showtime cannot be cancelled."}
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[10px]">
                    <dt className="text-stone-400">Bookings</dt>
                    <dd className="text-right text-stone-200">{cancellationPreview.bookingCount}</dd>
                    <dt className="text-stone-400">Seats affected</dt>
                    <dd className="text-right text-stone-200">{cancellationPreview.seatCount}</dd>
                    <dt className="text-stone-400">Online refunds</dt>
                    <dd className="text-right text-stone-200">
                      {(cancellationPreview.refundedOnline.amount / 100).toLocaleString("en-US", {
                        style: "currency",
                        currency: cancellationPreview.refundedOnline.currency,
                      })}
                    </dd>
                    <dt className="text-stone-400">Owed at counter</dt>
                    <dd className="text-right text-stone-200">
                      {(cancellationPreview.owedAtCounter.amount / 100).toLocaleString("en-US", {
                        style: "currency",
                        currency: cancellationPreview.owedAtCounter.currency,
                      })}
                    </dd>
                    <dt className="text-stone-400">Live seat holds</dt>
                    <dd className="text-right text-stone-200">{cancellationPreview.liveHoldCount}</dd>
                    <dt className="text-stone-400">Emails / SMS</dt>
                    <dd className="text-right text-stone-200">
                      {cancellationPreview.emailCount} / {cancellationPreview.smsCount}
                    </dd>
                  </dl>
                  <p className="mt-3 border-t border-white/[0.08] pt-2 text-[10px] leading-4 text-stone-500">
                    Preview only. This does not cancel the showtime.
                  </p>
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </dialog>
  );
}

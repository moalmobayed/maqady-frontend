"use client";

import { Download, LoaderCircle } from "@/components/ui/icons";
import { useState, useId } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { addDays, cinemaToday } from "@/lib/cinema-date";
import { adminHttp, fileNameFrom, saveBlob, toApiError } from "@/lib/http/client";
import { Popover } from "./popover";
import { toolbarButton, toolbarSelect } from "./styles";

export type ExportPeriod = "day" | "7d" | "30d" | "custom" | "all";

const PERIODS: { value: ExportPeriod; label: string }[] = [
  { value: "day", label: "Last day" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "custom", label: "Specific period" },
  { value: "all", label: "All time" },
];

const PERIOD_DAYS: Record<"day" | "7d" | "30d", number> = { day: 1, "7d": 7, "30d": 30 };

/** The cinema-date range a period means, counting today; null for all time. */
export function periodRange(
  period: ExportPeriod,
  custom: { from: string; to: string },
  today: string = cinemaToday(),
): { dateFrom: string; dateTo: string } | null {
  if (period === "all") return null;
  if (period === "custom") return { dateFrom: custom.from, dateTo: custom.to };
  return { dateFrom: addDays(today, -(PERIOD_DAYS[period] - 1)), dateTo: today };
}

/**
 * The Export button for any admin list: choose last day, 7 or 30 days, a specific period or
 * all time, then the CSV downloads. `path` is under the admin API (e.g. "exports/bookings.csv");
 * `params` are the list's current filters, sent along.
 */
export function ExportMenu({
  path,
  params = {},
  fallbackFileName,
  periodNote,
  allTimeLabel = "All time",
}: {
  path: string;
  params?: Record<string, string | number | null | undefined>;
  fallbackFileName: string;
  /** What the dates apply to, e.g. "booking date" or "sign-up date". */
  periodNote: string;
  /** The label of the widest choice, for exports that cap it (e.g. "Last 366 days"). */
  allTimeLabel?: string;
}) {
  const showToast = useToast();
  const radioName = useId();
  const [period, setPeriod] = useState<ExportPeriod>("30d");
  const [custom, setCustom] = useState(() => {
    const today = cinemaToday();
    return { from: addDays(today, -6), to: today };
  });
  const [busy, setBusy] = useState(false);
  const customInvalid = period === "custom" && (!custom.from || !custom.to || custom.from > custom.to);

  async function download(close: () => void) {
    if (busy || customInvalid) return;
    setBusy(true);
    try {
      const query: Record<string, string | number> = {};
      for (const [key, value] of Object.entries(params)) {
        if (value !== "" && value !== null && value !== undefined && key !== "dateFrom" && key !== "dateTo") query[key] = value;
      }
      const range = periodRange(period, custom);
      if (range) Object.assign(query, range);
      const response = await adminHttp.get<Blob>(path, { params: query, responseType: "blob", timeout: 120_000 });
      const fileName = fileNameFrom(response.headers["content-disposition"], fallbackFileName);
      saveBlob(response.data, fileName);
      showToast({ variant: "success", title: "Export downloaded", message: fileName });
      close();
    } catch (error) {
      showToast({ variant: "error", title: "Export failed", message: toApiError(error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Popover
      buttonClassName={toolbarButton}
      label={
        <>
          {busy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
          {busy ? "Preparing export…" : "Export"}
        </>
      }
    >
      {(close) => (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void download(close);
          }}
          className="grid w-64 gap-2"
        >
          <fieldset className="grid gap-1">
            <legend className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-500">
              Period · by {periodNote}
            </legend>
            {PERIODS.map((option) => (
              <label key={option.value} className="flex min-h-8 cursor-pointer items-center gap-2 text-[13px] text-stone-200">
                <input
                  type="radio"
                  name={radioName}
                  value={option.value}
                  checked={period === option.value}
                  onChange={() => setPeriod(option.value)}
                  className="size-4 accent-orange-500"
                />
                {option.value === "all" ? allTimeLabel : option.label}
              </label>
            ))}
          </fieldset>
          {period === "custom" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-[11px] text-stone-400">
                From
                <input
                  type="date"
                  value={custom.from}
                  max={custom.to || undefined}
                  onChange={(event) => setCustom((current) => ({ ...current, from: event.target.value }))}
                  className={toolbarSelect}
                />
              </label>
              <label className="grid gap-1 text-[11px] text-stone-400">
                To
                <input
                  type="date"
                  value={custom.to}
                  min={custom.from || undefined}
                  onChange={(event) => setCustom((current) => ({ ...current, to: event.target.value }))}
                  className={toolbarSelect}
                />
              </label>
              {customInvalid && (
                <p role="alert" className="col-span-2 text-[11px] text-rose-300">
                  Choose a start date on or before the end date.
                </p>
              )}
            </div>
          )}
          <p className="text-[11px] leading-4 text-stone-500">The list&apos;s current filters are applied too.</p>
          <button
            type="submit"
            disabled={busy || customInvalid}
            aria-busy={busy}
            className="mt-1 inline-flex h-10 items-center justify-center gap-2 bg-orange-600 px-3 text-[13px] font-bold text-[#0d0b0a] hover:bg-orange-500 disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
            {busy ? "Preparing export…" : "Download CSV"}
          </button>
        </form>
      )}
    </Popover>
  );
}

"use client";

import {
  Banknote,
  Gauge,
  Landmark,
  Ticket,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminOperationsPanels } from "@/components/admin/admin-operations-panels";
import {
  AdminOverviewHeader,
  type AdminTheaterFilter,
} from "@/components/admin/admin-overview-header";
import {
  AdminOverviewKpis,
  type OverviewKpi,
} from "@/components/admin/admin-overview-kpis";
import { AdminOverviewSkeleton } from "@/components/admin/admin-overview-skeleton";
import { AdminOccupancyHeatmapPanel } from "@/components/admin/admin-occupancy-heatmap-panel";
import { AdminPaymentMethodsPanel } from "@/components/admin/admin-payment-methods-panel";
import { AdminRevenueByTheaterPanel } from "@/components/admin/admin-revenue-by-theater-panel";
import { AdminRevenueFormatPanel } from "@/components/admin/admin-revenue-format-panel";
import { AdminRevenueTrendPanel } from "@/components/admin/admin-revenue-trend-panel";
import { AdminTopMoviesPanel } from "@/components/admin/admin-top-movies-panel";
import {
  formatChange,
  formatEgp,
  formatPercent,
  getRangeLabel,
} from "@/components/admin/overview-formatters";
import {
  isAdminOverviewData,
  type AdminOverviewData,
  type AdminOverviewPeriod,
  type OverviewRange,
  type TheaterOverview,
} from "@/lib/admin/overview-data";

const periodValues: Record<OverviewRange, AdminOverviewPeriod> = {
  today: "today",
  "7-days": "7d",
  "30-days": "30d",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchAdminOverview(
  range: OverviewRange,
  theaterFilter: AdminTheaterFilter,
): Promise<AdminOverviewData> {
  const searchParams = new URLSearchParams({
    period: periodValues[range],
  });
  if (theaterFilter !== "all") {
    searchParams.set("theaterId", String(theaterFilter));
  }

  const response = await fetch(`/api/admin/overview?${searchParams}`, {
    cache: "no-store",
    headers: { accept: "application/json" },
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The overview service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : "We couldn't load the overview. Please try again.";
    throw new Error(message);
  }

  if (!isAdminOverviewData(payload)) {
    throw new Error("The overview service returned incomplete information.");
  }

  return payload;
}

function changeTone(
  change: number | null,
): "negative" | "positive" | "neutral" {
  if (change === null || change === 0) return "neutral";
  return change > 0 ? "positive" : "negative";
}

function getCsvValue(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function AdminOverview() {
  const [range, setRange] = useState<OverviewRange>("7-days");
  const [theaterFilter, setTheaterFilter] =
    useState<AdminTheaterFilter>("all");
  const [availableTheaters, setAvailableTheaters] = useState<
    TheaterOverview[]
  >([]);
  const query = useQuery({
    queryKey: ["admin-overview", periodValues[range], theaterFilter],
    queryFn: () => fetchAdminOverview(range, theaterFilter),
    staleTime: 30_000,
  });

  if (query.isPending) {
    return <AdminOverviewSkeleton />;
  }

  if (!query.data) {
    return (
      <div className="mx-auto max-w-xl border border-rose-400/20 bg-rose-400/[0.05] p-6 text-center">
        <p role="alert" className="text-sm text-rose-200">
          {query.error instanceof Error
            ? query.error.message
            : "We couldn't load the overview. Please try again."}
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="mt-4 border border-white/15 px-4 py-2 text-sm text-stone-100 hover:border-white/30"
        >
          Try again
        </button>
      </div>
    );
  }

  const data = query.data;
  const theatersForFilter =
    theaterFilter === "all" ? data.theaters : availableTheaters;
  const selectedTheaters = data.theaters;
  const selectedTheater =
    data.theater ??
    selectedTheaters.find((theater) => theater.id === theaterFilter);
  const theaterScope =
    theaterFilter === "all"
      ? "All cinemas"
      : selectedTheater?.name ??
        theatersForFilter.find((theater) => theater.id === theaterFilter)
          ?.name ??
        "Selected cinema";
  const rangeTrend =
    range === "today"
      ? data.revenueTrend.slice(-1)
      : range === "7-days"
        ? data.revenueTrend.slice(-7)
        : data.revenueTrend;

  const kpis: OverviewKpi[] = [
    {
      label: "Revenue",
      value: formatEgp(data.kpis.revenue.value),
      detail: formatChange(data.kpis.revenue.change),
      icon: Wallet,
      tone: changeTone(data.kpis.revenue.change),
    },
    {
      label: "Tickets sold",
      value: new Intl.NumberFormat("en-US").format(
        data.kpis.ticketsSold.value,
      ),
      detail: formatChange(data.kpis.ticketsSold.change),
      icon: Ticket,
      tone: changeTone(data.kpis.ticketsSold.change),
    },
    {
      label: "Occupancy",
      value: formatPercent(data.kpis.occupancy.value),
      detail: formatChange(data.kpis.occupancy.change),
      icon: Gauge,
      tone: changeTone(data.kpis.occupancy.change),
    },
    {
      label: "Avg. ticket",
      value:
        data.kpis.averageTicket.value === null
          ? "—"
          : formatEgp(data.kpis.averageTicket.value),
      detail: formatChange(data.kpis.averageTicket.change),
      icon: Banknote,
      tone: changeTone(data.kpis.averageTicket.change),
    },
    {
      label: "Counter share",
      value: formatPercent(data.kpis.counterShare.value),
      detail: formatChange(data.kpis.counterShare.change),
      icon: Landmark,
      tone: changeTone(data.kpis.counterShare.change),
    },
  ];

  function updateTheaterFilter(filter: AdminTheaterFilter) {
    if (theaterFilter === "all" && data.theaters.length > 0) {
      setAvailableTheaters(data.theaters);
    }
    setTheaterFilter(filter);
  }

  function exportCsv() {
    const rows = [
      ["Metric", "Value"],
      ["Timeframe", getRangeLabel(range)],
      ["Cinema", theaterScope],
      ["Revenue", data.kpis.revenue.value],
      ["Tickets sold", data.kpis.ticketsSold.value],
      ["Occupancy", formatPercent(data.kpis.occupancy.value)],
      ["Average ticket", data.kpis.averageTicket.value ?? "—"],
      ["Counter share", formatPercent(data.kpis.counterShare.value)],
      ...selectedTheaters.map((theater) => [
        `${theater.name} revenue`,
        theater.revenue,
      ]),
    ];
    const csv = rows.map((row) => row.map(getCsvValue).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `maqady-overview-${periodValues[range]}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      {query.isFetching && (
        <p role="status" className="text-right text-xs text-stone-400">
          Updating overview…
        </p>
      )}
      {query.isError && (
        <p role="alert" className="text-sm text-rose-200">
          The latest overview refresh failed. Showing the last loaded data.
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="ml-2 underline"
          >
            Try again
          </button>
        </p>
      )}
      <AdminOverviewHeader
        theaters={theatersForFilter}
        range={range}
        theaterFilter={theaterFilter}
        theaterScope={theaterScope}
        onRangeChange={setRange}
        onTheaterChange={updateTheaterFilter}
        onExport={exportCsv}
      />
      <AdminOverviewKpis kpis={kpis} />
      <AdminRevenueTrendPanel
        range={range}
        theaters={selectedTheaters}
        trend={rangeTrend}
      />
      <AdminRevenueByTheaterPanel
        theaters={selectedTheaters}
        theaterFilter={theaterFilter}
        onSelectTheater={updateTheaterFilter}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <AdminPaymentMethodsPanel
          methods={data.paymentMethods}
          totalRevenue={data.kpis.revenue.value}
        />
        <AdminRevenueFormatPanel formats={data.formats} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <AdminTopMoviesPanel movies={data.topMovies} />
        <AdminOccupancyHeatmapPanel occupancy={data.occupancy} />
      </div>
      <AdminOperationsPanels tonight={data.tonight} alerts={data.alerts} />
    </div>
  );
}

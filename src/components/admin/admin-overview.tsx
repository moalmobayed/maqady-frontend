"use client";

import {
  Banknote,
  Gauge,
  Landmark,
  Ticket,
  Wallet,
} from "@/components/ui/icons";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminOperationsPanels } from "@/components/admin/admin-operations-panels";
import { AdminPanel } from "@/components/admin/admin-panel";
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
import { AdminRevenueByTheaterPanel } from "@/components/admin/admin-revenue-by-theater-panel";
import { AdminRevenueFormatPanel } from "@/components/admin/admin-revenue-format-panel";
import { AdminTopMoviesPanel } from "@/components/admin/admin-top-movies-panel";
import {
  formatChange,
  formatEgp,
  formatPercent,
} from "@/components/admin/overview-formatters";
import {
  isAdminOverviewData,
  type AdminOverviewData,
  type AdminOverviewPeriod,
  type OverviewRange,
  type TheaterOverview,
} from "@/lib/admin/overview-data";

const AdminRevenueTrendPanel = dynamic(
  () =>
    import("@/components/admin/admin-revenue-trend-panel").then(
      (module) => module.AdminRevenueTrendPanel,
    ),
  {
    loading: () => (
      <AdminPanel title="Revenue">
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading revenue chart"
          className="h-[220px] animate-pulse bg-white/[0.03] sm:h-[260px]"
        />
      </AdminPanel>
    ),
  },
);

const AdminPaymentMethodsPanel = dynamic(
  () =>
    import("@/components/admin/admin-payment-methods-panel").then(
      (module) => module.AdminPaymentMethodsPanel,
    ),
  {
    loading: () => (
      <AdminPanel title="Payment methods">
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading payment methods chart"
          className="grid min-h-[210px] items-center gap-5 sm:grid-cols-[minmax(150px,0.8fr)_minmax(0,1.2fr)]"
        >
          <div
            aria-hidden="true"
            className="mx-auto size-[170px] animate-pulse rounded-full bg-white/[0.03]"
          />
          <div aria-hidden="true" className="space-y-3">
            <div className="h-3 animate-pulse bg-white/[0.03]" />
            <div className="h-3 animate-pulse bg-white/[0.03]" />
            <div className="h-3 animate-pulse bg-white/[0.03]" />
          </div>
        </div>
      </AdminPanel>
    ),
  },
);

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

export function AdminOverview() {
  const [range, setRange] = useState<OverviewRange>("7-days");
  const [theaterFilter, setTheaterFilter] =
    useState<AdminTheaterFilter>("all");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [availableTheaters, setAvailableTheaters] = useState<
    TheaterOverview[]
  >([]);
  const query = useQuery({
    queryKey: ["admin-overview", periodValues[range], theaterFilter],
    queryFn: () => fetchAdminOverview(range, theaterFilter),
    staleTime: 30_000,
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    void Promise.all([
      import("@/components/admin/admin-revenue-trend-panel"),
      import("@/components/admin/admin-payment-methods-panel"),
    ]).catch((error: unknown) => {
      console.error("Admin chart preload failed:", error);
    });
  }, []);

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

  async function exportCsv() {
    setExporting(true);
    setExportError(null);

    const searchParams = new URLSearchParams({
      period: periodValues[range],
    });
    if (theaterFilter !== "all") {
      searchParams.set("theaterId", String(theaterFilter));
    }

    try {
      const response = await fetch(
        `/api/admin/exports/overview.csv?${searchParams}`,
        {
          cache: "no-store",
          headers: { accept: "text/csv, application/json" },
        },
      );

      if (!response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        const message =
          isRecord(payload) && typeof payload.message === "string"
            ? payload.message
            : `The overview export failed (HTTP ${response.status}). Please try again.`;
        throw new Error(message);
      }

      const csv = await response.blob();
      const url = URL.createObjectURL(csv);
      const link = document.createElement("a");
      link.href = url;
      link.download = `maqady-overview-${periodValues[range]}${
        theaterFilter === "all" ? "" : `-theater-${theaterFilter}`
      }.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "We couldn't export the overview. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      {exportError && (
        <p role="alert" className="text-sm text-rose-200">
          {exportError}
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
        onExport={() => void exportCsv()}
        exporting={exporting}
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

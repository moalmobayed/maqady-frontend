"use client";

import { useQuery } from "@tanstack/react-query";
import { formatCompactEgp, formatPercentChange } from "@/components/admin/overview-formatters";
import { hallsApi, theatersApi } from "@/lib/admin/theaters/api";
import type { Theater } from "@/lib/admin/theaters/types";
import { Card, ErrorBlock, FORMAT_LABELS, LoadingBlock, StatCard, egp, formatCount } from "./theater-ui";

export const hallsKey = (theaterId: number) => ["admin", "halls", theaterId] as const;

function tone(change: number | null): "positive" | "negative" | "neutral" {
  if (change === null || change === 0) return "neutral";
  return change > 0 ? "positive" : "negative";
}

function changeText(change: number | null, suffix: string): string {
  return change === null ? "No previous data" : `${formatPercentChange(change)} ${suffix}`;
}

export function TheaterOverviewTab({ theater }: { theater: Theater }) {
  const month = useQuery({
    queryKey: ["admin", "overview", "30d", theater.id],
    queryFn: () => theatersApi.overview("30d", theater.id),
  });
  const today = useQuery({
    queryKey: ["admin", "overview", "today", theater.id],
    queryFn: () => theatersApi.overview("today", theater.id),
  });
  const halls = useQuery({ queryKey: hallsKey(theater.id), queryFn: () => hallsApi.ofTheater(theater.id) });

  if (month.isPending || today.isPending) return <LoadingBlock rows={5} />;
  if (month.isError) return <ErrorBlock message={month.error.message} onRetry={() => void month.refetch()} />;
  if (today.isError) return <ErrorBlock message={today.error.message} onRetry={() => void today.refetch()} />;

  const { revenue, ticketsSold, occupancy } = month.data.kpis;
  const todayHalls = today.data.byHall ?? [];
  const showtimesToday = todayHalls.reduce((sum, hall) => sum + hall.showtimeCount, 0);
  const hallsInUse = todayHalls.filter((hall) => hall.showtimeCount > 0).length;
  const occupancyPoints =
    occupancy.value !== null && occupancy.previous !== null
      ? Math.round((occupancy.value - occupancy.previous) * 100)
      : null;

  const formatOf = new Map((halls.data ?? []).map((hall) => [hall.id, FORMAT_LABELS[hall.format]]));
  const byHall = month.data.byHall ?? [];
  const maxRevenue = Math.max(1, ...byHall.map((row) => row.revenue.amount));

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,210px),1fr))] gap-2.5">
        <StatCard
          label="Revenue · 30 days"
          value={formatCompactEgp(revenue.value.amount / 100)}
          detail={changeText(revenue.change, "vs previous 30 days")}
          tone={tone(revenue.change)}
        />
        <StatCard
          label="Tickets · 30 days"
          value={formatCount(ticketsSold.value)}
          detail={changeText(ticketsSold.change, "vs previous 30 days")}
          tone={tone(ticketsSold.change)}
        />
        <StatCard
          label="Occupancy"
          value={occupancy.value === null ? "—" : `${Math.round(occupancy.value * 100)}%`}
          detail={
            occupancyPoints === null
              ? "No previous data"
              : `${occupancyPoints > 0 ? "+" : ""}${occupancyPoints} pts`
          }
          tone={tone(occupancyPoints)}
        />
        <StatCard
          label="Showtimes today"
          value={String(showtimesToday)}
          detail={`${hallsInUse} ${hallsInUse === 1 ? "hall" : "halls"} in use`}
        />
      </div>

      <Card title="Revenue by hall · 30 days">
        {byHall.length === 0 ? (
          <p className="text-sm text-stone-400">No showtimes in the last 30 days.</p>
        ) : (
          byHall.map((row) => {
            const format = formatOf.get(row.hall.id);
            return (
              <div
                key={row.hall.id}
                className="grid grid-cols-[minmax(120px,190px)_minmax(0,1fr)_120px] items-center gap-3.5 text-sm"
              >
                <span className="truncate font-semibold text-stone-100">
                  {row.hall.name}
                  {format ? ` · ${format}` : ""}
                </span>
                <span className="h-2.5 bg-white/[0.08]">
                  <span
                    className="block h-full bg-orange-600"
                    style={{ width: `${((row.revenue.amount / maxRevenue) * 100).toFixed(1)}%` }}
                  />
                </span>
                <span className="text-right font-mono text-[13px] font-semibold">{egp(row.revenue)}</span>
              </div>
            );
          })
        )}
      </Card>
    </>
  );
}

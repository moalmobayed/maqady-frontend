import type { OverviewRange } from "@/lib/admin/overview-data";

export const overviewRangeOptions: { value: OverviewRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7-days", label: "7 days" },
  { value: "30-days", label: "30 days" },
];

export const rangeComparison: Record<OverviewRange, string> = {
  today: "vs previous day",
  "7-days": "vs previous 7 days",
  "30-days": "vs previous 30 days",
};

export function getRangeLabel(range: OverviewRange): string {
  return overviewRangeOptions.find((option) => option.value === range)?.label ?? range;
}

export function formatEgp(value: number): string {
  return `EGP ${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(value))}`;
}

export function formatCompactEgp(value: number): string {
  return `EGP ${new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 0,
  }).format(Math.round(value))}`;
}

export function formatPercent(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)}%`;
}

export function formatPercentChange(value: number | null): string {
  if (value === null) return "—";
  const formatted = new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(value);
  return `${value > 0 ? "+" : ""}${formatted}`;
}

export function formatChange(value: number | null): string {
  if (value === null) return "No previous-period data";
  return `${formatPercentChange(value)} vs previous period`;
}

export function formatDateOnly(value: string): string {
  return new Intl.DateTimeFormat("en-EG", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

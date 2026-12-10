import { addDays, cinemaToday } from "@/lib/cinema-date";
import type { SelectOption } from "@/components/ui/data-table/types";

/** The page-mode query every admin list takes (ADR 0005), plus the old cursor mode. */
const PAGE_KEYS = ["page", "pageSize", "sort", "order", "cursor", "limit"] as const;

/**
 * For a route handler that forwards an admin list to the API: keeps the page-mode keys and
 * this list's filters, drops empty values, and refuses a key given twice.
 */
export function pickListParams(
  searchParams: URLSearchParams,
  filters: readonly string[],
): { ok: true; params: URLSearchParams } | { ok: false; message: string } {
  const params = new URLSearchParams();
  for (const key of [...PAGE_KEYS, ...filters]) {
    const values = searchParams.getAll(key);
    if (values.length > 1) return { ok: false, message: `Provide ${key} at most once.` };
    const value = values[0]?.trim();
    if (value) params.set(key, value);
  }
  return { ok: true, params };
}

/** The page fields of a page-mode answer; cursor-mode answers get one page holding everything. */
export function parsePageMeta(
  value: Record<string, unknown>,
  itemCount: number,
): { page: number; pageSize: number; totalPages: number } {
  const whole = (field: unknown, fallback: number) =>
    typeof field === "number" && Number.isSafeInteger(field) && field >= 0 ? field : fallback;
  return {
    page: Math.max(1, whole(value.page, 1)),
    pageSize: Math.max(1, whole(value.pageSize, itemCount || 1)),
    totalPages: Math.max(1, whole(value.totalPages, 1)),
  };
}

export type ListPeriod = "today" | "7d" | "30d";

/** The "Period" filter the log tables offer. */
export const LIST_PERIOD_OPTIONS: readonly SelectOption[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

const PERIOD_DAYS: Record<ListPeriod, number> = { today: 1, "7d": 7, "30d": 30 };

function isListPeriod(value: string | undefined): value is ListPeriod {
  return value === "today" || value === "7d" || value === "30d";
}

/** A period as cinema dates (`dateFrom`/`dateTo`), counting today; {} for none. */
export function cinemaDateRange(period: string | undefined): { dateFrom?: string; dateTo?: string } {
  if (!isListPeriod(period)) return {};
  const today = cinemaToday();
  return { dateFrom: addDays(today, -(PERIOD_DAYS[period] - 1)), dateTo: today };
}

const CAIRO = "Africa/Cairo";

/** Cairo's UTC offset at an instant, as `+02:00` / `+03:00`. */
function cairoOffset(instant: Date): string {
  const name =
    new Intl.DateTimeFormat("en-US", { timeZone: CAIRO, timeZoneName: "longOffset" })
      .formatToParts(instant)
      .find((part) => part.type === "timeZoneName")?.value ?? "GMT+02:00";
  const match = /GMT([+-]\d{2}):?(\d{2})?/.exec(name);
  return match ? `${match[1]}:${match[2] ?? "00"}` : "+02:00";
}

/** The ISO instant Cairo's calendar day `date` (`YYYY-MM-DD`) starts at, with its offset. */
export function cairoDayStart(date: string): string {
  // Midnight UTC of that date sits inside the Cairo day (Cairo is ahead of UTC), so its offset
  // is the day's offset except on a DST switch, where the one at noon is read instead.
  const offset = cairoOffset(new Date(`${date}T12:00:00Z`));
  return `${date}T00:00:00${offset}`;
}

/** Today's calendar date in Cairo (`YYYY-MM-DD`). */
function cairoToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CAIRO, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A period as ISO instants (`from` inclusive, `to` exclusive) over Cairo calendar days; {} for none. */
export function cairoInstantRange(period: string | undefined): { from?: string; to?: string } {
  if (!isListPeriod(period)) return {};
  const today = cairoToday();
  return { from: cairoDayStart(addDays(today, -(PERIOD_DAYS[period] - 1))), to: cairoDayStart(addDays(today, 1)) };
}

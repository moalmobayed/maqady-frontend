import {
  exportAdminOverviewCsv,
  type AdminOverviewCsvParams,
} from "@/lib/admin/overview-service";
import type { AdminOverviewPeriod } from "@/lib/admin/overview-data";
import { addDays, cinemaToday } from "@/lib/cinema-date";

/**
 * The Overview's CSV export. It sits under the admin API proxy's path, so the shared
 * ExportMenu (which downloads `exports/<name>.csv` through `/api/admin/backend`) reaches it in
 * place of the generic forward; Next prefers this static route over the proxy's catch-all.
 *
 * The API exports at most 366 cinema days, and with no period and no dates it answers the last
 * 7 days. "All time" sends no dates, so here it means the longest span the API allows: the last
 * 366 cinema days, ending today.
 */
const MAX_EXPORT_DAYS = 366;

function getSingleParam(
  searchParams: URLSearchParams,
  key: string,
): string | null | undefined {
  const values = searchParams.getAll(key);
  return values.length > 1 ? undefined : (values[0] ?? null);
}

function isPeriod(value: string): value is AdminOverviewPeriod {
  return value === "today" || value === "7d" || value === "30d";
}

function isCinemaDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const period = getSingleParam(searchParams, "period");
  const dateFrom = getSingleParam(searchParams, "dateFrom");
  const dateTo = getSingleParam(searchParams, "dateTo");
  const theater = getSingleParam(searchParams, "theaterId");

  if (
    period === undefined ||
    dateFrom === undefined ||
    dateTo === undefined ||
    theater === undefined
  ) {
    return Response.json(
      { message: "Provide each export filter at most once." },
      { status: 400 },
    );
  }

  if (period !== null && !isPeriod(period)) {
    return Response.json(
      { message: "Choose a supported period: today, 7d, or 30d." },
      { status: 400 },
    );
  }

  if (period && (dateFrom || dateTo)) {
    return Response.json(
      { message: "Use period or dateFrom/dateTo, not both." },
      { status: 400 },
    );
  }

  if (
    (dateFrom && !isCinemaDate(dateFrom)) ||
    (dateTo && !isCinemaDate(dateTo))
  ) {
    return Response.json(
      { message: "Export dates must use the YYYY-MM-DD format." },
      { status: 400 },
    );
  }

  if (dateFrom && dateTo) {
    const firstDate = Date.parse(`${dateFrom}T00:00:00.000Z`);
    const lastDate = Date.parse(`${dateTo}T00:00:00.000Z`);
    const rangeDays = (lastDate - firstDate) / 86_400_000 + 1;
    if (rangeDays < 1 || rangeDays > MAX_EXPORT_DAYS) {
      return Response.json(
        { message: `The overview export covers at most ${MAX_EXPORT_DAYS} days. Choose a shorter period.` },
        { status: 400 },
      );
    }
  }

  let theaterId: number | undefined;
  if (theater !== null) {
    if (!/^[1-9]\d*$/.test(theater)) {
      return Response.json(
        { message: "theaterId must be a positive integer." },
        { status: 400 },
      );
    }
    theaterId = Number(theater);
    if (!Number.isSafeInteger(theaterId)) {
      return Response.json(
        { message: "theaterId must be a positive integer." },
        { status: 400 },
      );
    }
  }

  const allTime = !period && !dateFrom && !dateTo;
  const today = cinemaToday();
  const params: AdminOverviewCsvParams = allTime
    ? { dateFrom: addDays(today, -(MAX_EXPORT_DAYS - 1)), dateTo: today }
    : {
        ...(period ? { period } : {}),
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      };
  if (theaterId !== undefined) params.theaterId = theaterId;
  const result = await exportAdminOverviewCsv(params);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return new Response(result.body, {
    headers: {
      "cache-control": "no-store",
      "content-disposition":
        result.disposition ?? 'attachment; filename="maqady-overview.csv"',
      "content-type": result.contentType,
      "x-content-type-options": "nosniff",
    },
  });
}

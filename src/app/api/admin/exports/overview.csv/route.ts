import {
  exportAdminOverviewCsv,
  type AdminOverviewCsvParams,
} from "@/lib/admin/overview-service";
import type { AdminOverviewPeriod } from "@/lib/admin/overview-data";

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
    if (rangeDays < 1 || rangeDays > 366) {
      return Response.json(
        { message: "The export date range must be at most 366 days." },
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

  const params: AdminOverviewCsvParams = {
    ...(period ? { period } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
    ...(theaterId !== undefined ? { theaterId } : {}),
  };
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
      "content-disposition": 'attachment; filename="maqady-overview.csv"',
      "content-type": result.contentType,
      "x-content-type-options": "nosniff",
    },
  });
}

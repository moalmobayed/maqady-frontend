import { getAdminOverview } from "@/lib/admin/overview-service";
import type { AdminOverviewPeriod } from "@/lib/admin/overview-data";

function isOverviewPeriod(value: string | null): value is AdminOverviewPeriod {
  return value === "today" || value === "7d" || value === "30d";
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const periodValues = searchParams.getAll("period");
  if (periodValues.length !== 1 || !isOverviewPeriod(periodValues[0])) {
    return Response.json(
      { message: "Choose a supported overview period: today, 7d, or 30d." },
      { status: 400 },
    );
  }

  if (searchParams.has("dateFrom") || searchParams.has("dateTo")) {
    return Response.json(
      { message: "Use the period filter instead of dateFrom/dateTo." },
      { status: 400 },
    );
  }

  const theaterValues = searchParams.getAll("theaterId");
  let theaterId: number | undefined;
  if (theaterValues.length > 1) {
    return Response.json(
      { message: "Provide only one theaterId." },
      { status: 400 },
    );
  }
  if (theaterValues.length === 1) {
    const rawTheaterId = theaterValues[0];
    if (!/^[1-9]\d*$/.test(rawTheaterId)) {
      return Response.json(
        { message: "theaterId must be a positive integer." },
        { status: 400 },
      );
    }

    theaterId = Number(rawTheaterId);
    if (!Number.isSafeInteger(theaterId)) {
      return Response.json(
        { message: "theaterId must be a positive integer." },
        { status: 400 },
      );
    }
  }

  const result = await getAdminOverview(
    periodValues[0],
    theaterId,
  );
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      { status: result.status },
    );
  }

  return Response.json(result.data);
}

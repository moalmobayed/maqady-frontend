import { checkAdminShowtimes } from "@/lib/admin/showtimes/service";

function badRequest(message: string) {
  return Response.json(
    { message },
    { status: 400, headers: { "cache-control": "no-store" } },
  );
}

function isCinemaDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return badRequest("Provide a valid JSON request body.");
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return badRequest("Provide a valid showtime availability request.");
  }

  const value = payload as Record<string, unknown>;
  if (
    typeof value.movieId !== "number" ||
    !Number.isSafeInteger(value.movieId) ||
    value.movieId < 1 ||
    typeof value.hallId !== "number" ||
    !Number.isSafeInteger(value.hallId) ||
    value.hallId < 1 ||
    !Array.isArray(value.dates) ||
    value.dates.length === 0 ||
    !value.dates.every(isCinemaDate) ||
    typeof value.startTime !== "string" ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.startTime)
  ) {
    return badRequest("The showtime availability request is incomplete or invalid.");
  }

  const result = await checkAdminShowtimes({
    movieId: value.movieId,
    hallId: value.hallId,
    dates: value.dates,
    startTime: value.startTime,
  });
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }
  return Response.json(result.data, {
    headers: { "cache-control": "no-store" },
  });
}

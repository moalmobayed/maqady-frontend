import { createAdminShowtimes, getAdminShowtimes } from "@/lib/admin/showtimes/service";

function badRequest(message: string) {
  return Response.json({ message }, { status: 400, headers: { "cache-control": "no-store" } });
}

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const theaterValues = search.getAll("theaterId");
  if (theaterValues.length !== 1 || !/^[1-9]\d*$/.test(theaterValues[0])) {
    return badRequest("Provide exactly one valid theaterId.");
  }
  const dateValues = search.getAll("date");
  if (dateValues.length !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(dateValues[0])) {
    return badRequest("Provide exactly one valid cinema date.");
  }
  const cinemaDate = dateValues[0];
  const parsedDate = new Date(`${cinemaDate}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== cinemaDate) {
    return badRequest("Provide exactly one valid cinema date.");
  }
  const cursorValues = search.getAll("cursor");
  if (cursorValues.length > 1 || (cursorValues.length === 1 && !cursorValues[0].trim())) {
    return badRequest("Provide at most one non-empty cursor.");
  }
  const limitValues = search.getAll("limit");
  if (limitValues.length > 1) return badRequest("Provide at most one limit.");
  const limit = limitValues[0] ? Number(limitValues[0]) : 20;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    return badRequest("Limit must be between 1 and 100.");
  }

  const result = await getAdminShowtimes(
    Number(theaterValues[0]),
    cinemaDate,
    cursorValues[0],
    limit,
  );
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      { status: result.status, headers: { "cache-control": "no-store" } },
    );
  }
  return Response.json(result.data, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (
    !idempotencyKey ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      idempotencyKey,
    )
  ) {
    return badRequest("Provide a valid Idempotency-Key UUID header.");
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return badRequest("Provide a valid JSON request body.");
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return badRequest("Provide a valid showtime request body.");
  }

  const value = payload as Record<string, unknown>;
  if (typeof value.movieId !== "number" || !Number.isSafeInteger(value.movieId) || value.movieId < 1 ||
      typeof value.hallId !== "number" || !Number.isSafeInteger(value.hallId) || value.hallId < 1 ||
      !Array.isArray(value.dates) || value.dates.length === 0 ||
      !value.dates.every((date) => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) ||
      typeof value.startTime !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.startTime) ||
      typeof value.skipUnavailable !== "boolean") {
    return badRequest("The showtime request is incomplete or invalid.");
  }

  if (typeof value.prices !== "object" || value.prices === null || Array.isArray(value.prices)) {
    return badRequest("Provide front, middle, and back prices.");
  }
  const prices = value.prices as Record<string, unknown>;
  for (const zone of ["front", "middle", "back"]) {
    if (typeof prices[zone] !== "object" || prices[zone] === null || Array.isArray(prices[zone])) {
      return badRequest("Provide front, middle, and back prices.");
    }
    const money = prices[zone] as Record<string, unknown>;
    if (typeof money.amount !== "number" || !Number.isSafeInteger(money.amount) || money.amount < 0 ||
        money.currency !== "EGP") {
      return badRequest("Prices must contain a non-negative EGP amount.");
    }
  }

  const result = await createAdminShowtimes(
    idempotencyKey,
    {
      movieId: value.movieId,
      hallId: value.hallId,
      dates: value.dates,
      startTime: value.startTime,
      prices: prices as {
        front: { amount: number; currency: string };
        middle: { amount: number; currency: string };
        back: { amount: number; currency: string };
      },
      skipUnavailable: value.skipUnavailable,
    },
  );
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      { status: result.status, headers: { "cache-control": "no-store" } },
    );
  }
  return Response.json(result.data, { headers: { "cache-control": "no-store" } });
}

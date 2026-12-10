import {
  getAdminShowtimeDetail,
  updateAdminShowtime,
} from "@/lib/admin/showtimes/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ showtimeId: string }> },
) {
  const { showtimeId } = await context.params;
  if (!/^[1-9]\d*$/.test(showtimeId)) {
    return Response.json(
      { message: "Provide a valid showtime ID." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const result = await getAdminShowtimeDetail(Number(showtimeId));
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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ showtimeId: string }> },
) {
  const { showtimeId } = await context.params;
  if (!/^[1-9]\d*$/.test(showtimeId)) {
    return Response.json(
      { message: "Provide a valid showtime ID." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (
    !idempotencyKey ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      idempotencyKey,
    )
  ) {
    return Response.json(
      { message: "Provide a valid Idempotency-Key UUID header." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON request body." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return Response.json(
      { message: "Provide a valid showtime update body." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const prices = (payload as Record<string, unknown>).prices;
  if (typeof prices !== "object" || prices === null || Array.isArray(prices)) {
    return Response.json(
      { message: "Provide front, middle, and back prices." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  for (const zone of ["front", "middle", "back"]) {
    const value = (prices as Record<string, unknown>)[zone];
    if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value) ||
      typeof (value as Record<string, unknown>).amount !== "number" ||
      !Number.isSafeInteger((value as Record<string, unknown>).amount) ||
      ((value as Record<string, unknown>).amount as number) < 0 ||
      (value as Record<string, unknown>).currency !== "EGP"
    ) {
      return Response.json(
        { message: "Prices must contain non-negative EGP amounts." },
        { status: 400, headers: { "cache-control": "no-store" } },
      );
    }
  }

  const result = await updateAdminShowtime(
    Number(showtimeId),
    idempotencyKey,
    { prices: prices as {
      front: { amount: number; currency: string };
      middle: { amount: number; currency: string };
      back: { amount: number; currency: string };
    } },
  );
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      { status: result.status, headers: { "cache-control": "no-store" } },
    );
  }
  return Response.json(result.data, {
    headers: { "cache-control": "no-store" },
  });
}

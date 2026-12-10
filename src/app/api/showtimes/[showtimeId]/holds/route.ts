import {
  callBookingApi,
  crossSiteRefusal,
  customerAccessToken,
  forgetHoldCode,
  idempotencyKeyOf,
  isSameOrigin,
  isShowtimeId,
  parseJson,
  passThrough,
  rememberHoldCode,
  storedHoldCode,
} from "@/lib/booking/server";

type RouteContext = { params: Promise<{ showtimeId: string }> };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * "Continue" on the seat map: holds the seats for 5 minutes, as the signed-in customer or as a
 * guest. A guest's hold code goes into an httpOnly cookie and is taken out of the answer; the
 * previous guest hold of this browser is sent along so the API releases it.
 */
export async function POST(request: Request, { params }: RouteContext) {
  if (!isSameOrigin(request)) return crossSiteRefusal();
  const { showtimeId } = await params;
  if (!isShowtimeId(showtimeId)) {
    return Response.json({ message: "Invalid showtime ID." }, { status: 400 });
  }
  const idempotencyKey = idempotencyKeyOf(request);
  if (!idempotencyKey) {
    return Response.json({ message: "An Idempotency-Key header is required." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "The request body is invalid." }, { status: 400 });
  }
  const seats = isRecord(body) ? body.seats : undefined;
  if (!Array.isArray(seats) || !seats.every((seat) => typeof seat === "string")) {
    return Response.json({ message: "Choose at least one seat." }, { status: 400 });
  }

  const result = await callBookingApi(`showtimes/${showtimeId}/holds`, {
    method: "POST",
    accessToken: await customerAccessToken(),
    holdCode: await storedHoldCode(null),
    idempotencyKey,
    data: { seats },
  });
  if (!result.ok) return result.response;
  if (!result.response.ok) return passThrough(result.response);

  const hold = parseJson(result.response.data);
  if (!isRecord(hold) || typeof hold.reference !== "string") {
    return Response.json({ message: "The booking service returned an unexpected response." }, { status: 502 });
  }
  if (typeof hold.holdCode === "string") {
    await rememberHoldCode(hold.reference, hold.holdCode);
  } else {
    await forgetHoldCode();
  }
  const { holdCode: _secret, ...rest } = hold;
  void _secret;
  return Response.json(rest, { status: result.response.status, headers: { "cache-control": "no-store" } });
}

import {
  callBookingApi,
  crossSiteRefusal,
  customerAccessToken,
  idempotencyKeyOf,
  isBookingReference,
  isSameOrigin,
  notFound,
  passThrough,
} from "@/lib/booking/server";

type RouteContext = { params: Promise<{ reference: string }> };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** "Pay": the signed-in owner pays for the hold with a simulated test token. */
export async function POST(request: Request, { params }: RouteContext) {
  if (!isSameOrigin(request)) return crossSiteRefusal();
  const { reference } = await params;
  if (!isBookingReference(reference)) return notFound();
  const idempotencyKey = idempotencyKeyOf(request);
  if (!idempotencyKey) {
    return Response.json({ message: "An Idempotency-Key header is required." }, { status: 400 });
  }
  const accessToken = await customerAccessToken();
  if (!accessToken) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "The request body is invalid." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.method !== "string" || typeof body.token !== "string") {
    return Response.json({ message: "Choose how to pay." }, { status: 400 });
  }

  const result = await callBookingApi(`bookings/${reference}/payments`, {
    method: "POST",
    accessToken,
    idempotencyKey,
    data: { method: body.method, token: body.token },
  });
  return result.ok ? passThrough(result.response) : result.response;
}

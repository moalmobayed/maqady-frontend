import {
  callBookingApi,
  crossSiteRefusal,
  customerAccessToken,
  forgetHoldCode,
  idempotencyKeyOf,
  isBookingReference,
  isSameOrigin,
  notFound,
  passThrough,
  storedHoldCode,
} from "@/lib/booking/server";

type RouteContext = { params: Promise<{ reference: string }> };

/**
 * After signing in during the booking: the guest hold this browser made becomes the customer's.
 * The hold code comes from the httpOnly cookie, never from the page.
 */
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
      { error: { code: "UNAUTHENTICATED", message: "Sign in to continue." } },
      { status: 401 },
    );
  }
  const holdCode = await storedHoldCode(reference);
  if (!holdCode) return notFound();

  const result = await callBookingApi(`holds/${reference}/claims`, {
    method: "POST",
    accessToken,
    holdCode,
    idempotencyKey,
  });
  if (!result.ok) return result.response;
  if (result.response.ok) await forgetHoldCode();
  return passThrough(result.response);
}

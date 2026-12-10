import {
  callBookingApi,
  customerAccessToken,
  isBookingReference,
  notFound,
  passThrough,
  storedHoldCode,
} from "@/lib/booking/server";

type RouteContext = { params: Promise<{ reference: string }> };

/** A booking as its holder reads it: the owner by session, a guest by this browser's hold code. */
export async function GET(_request: Request, { params }: RouteContext) {
  const { reference } = await params;
  if (!isBookingReference(reference)) return notFound();
  const result = await callBookingApi(`bookings/${reference}`, {
    accessToken: await customerAccessToken(),
    holdCode: await storedHoldCode(reference),
  });
  return result.ok ? passThrough(result.response) : result.response;
}

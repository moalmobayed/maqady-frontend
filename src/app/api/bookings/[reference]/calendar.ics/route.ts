import {
  callBookingApi,
  customerAccessToken,
  isBookingReference,
  notFound,
  passThrough,
} from "@/lib/booking/server";

type RouteContext = { params: Promise<{ reference: string }> };

/** The owner's ticket download, fetched with the session token (never a token in a URL). */
export async function GET(_request: Request, { params }: RouteContext) {
  const { reference } = await params;
  if (!isBookingReference(reference)) return notFound();
  const accessToken = await customerAccessToken();
  if (!accessToken) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." } },
      { status: 401 },
    );
  }
  const result = await callBookingApi(`bookings/${reference}/calendar.ics`, { accessToken });
  return result.ok ? passThrough(result.response) : result.response;
}

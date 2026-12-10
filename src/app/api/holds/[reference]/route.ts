import {
  callBookingApi,
  crossSiteRefusal,
  customerAccessToken,
  forgetHoldCode,
  isBookingReference,
  isSameOrigin,
  notFound,
  passThrough,
  storedHoldCode,
} from "@/lib/booking/server";

type RouteContext = { params: Promise<{ reference: string }> };

/** Releases a hold ("Back to seats"): the seats are free again at once. */
export async function DELETE(request: Request, { params }: RouteContext) {
  if (!isSameOrigin(request)) return crossSiteRefusal();
  const { reference } = await params;
  if (!isBookingReference(reference)) return notFound();
  const holdCode = await storedHoldCode(reference);
  const result = await callBookingApi(`holds/${reference}`, {
    method: "DELETE",
    accessToken: await customerAccessToken(),
    holdCode,
  });
  if (!result.ok) return result.response;
  if (result.response.ok && holdCode) await forgetHoldCode();
  return passThrough(result.response);
}

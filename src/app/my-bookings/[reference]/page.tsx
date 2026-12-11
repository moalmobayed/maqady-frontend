import { notFound, redirect } from "next/navigation";
import { isBookingReference } from "@/lib/booking/server";

type Props = { params: Promise<{ reference: string }> };

/** The booking link in Maqady's emails (`/my-bookings/<ref>`) opens the booking's ticket page. */
export default async function MyBookingRoute({ params }: Props) {
  const { reference } = await params;
  if (!isBookingReference(reference)) notFound();
  redirect(`/bookings/${reference}`);
}

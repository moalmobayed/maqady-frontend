import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingState } from "@/components/booking/booking-state";
import { CheckoutPage } from "@/components/booking/checkout-page";
import { isBookingReference } from "@/lib/booking/server";
import { getCurrentProfile } from "@/lib/profile/service";

export const metadata: Metadata = {
  title: "Checkout | Maqady",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ reference: string }> };

export default async function CheckoutRoute({ params }: Props) {
  const { reference } = await params;
  if (!isBookingReference(reference)) notFound();

  const profile = await getCurrentProfile();
  if (!profile.ok && profile.kind === "unauthenticated") {
    return <BookingState kind="session" title="Checkout" returnTo={`/bookings/${reference}/checkout`} />;
  }
  return <CheckoutPage reference={reference} email={profile.ok ? profile.customer.email : null} />;
}

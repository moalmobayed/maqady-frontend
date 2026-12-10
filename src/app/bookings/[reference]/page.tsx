import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingConfirmationPage } from "@/components/booking/booking-confirmation-page";
import { BookingState } from "@/components/booking/booking-state";
import { isBookingReference } from "@/lib/booking/server";
import { getCurrentProfile } from "@/lib/profile/service";

export const metadata: Metadata = {
  title: "Your Booking | Maqady",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ reference: string }> };

export default async function BookingConfirmationRoute({ params }: Props) {
  const { reference } = await params;
  if (!isBookingReference(reference)) notFound();

  const profile = await getCurrentProfile();
  if (!profile.ok && profile.kind === "unauthenticated") {
    return <BookingState kind="session" title="Confirmation" returnTo={`/bookings/${reference}`} />;
  }
  return (
    <BookingConfirmationPage
      reference={reference}
      email={profile.ok ? profile.customer.email : null}
      hasPhone={profile.ok && profile.customer.phone !== null}
    />
  );
}

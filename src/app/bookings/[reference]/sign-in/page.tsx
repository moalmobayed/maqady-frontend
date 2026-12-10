import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingSignInPage } from "@/components/booking/booking-sign-in-page";
import { isBookingReference } from "@/lib/booking/server";

export const metadata: Metadata = {
  title: "Sign In to Continue | Maqady",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ reference: string }> };

export default async function BookingSignInRoute({ params }: Props) {
  const { reference } = await params;
  if (!isBookingReference(reference)) notFound();
  return <BookingSignInPage reference={reference} />;
}

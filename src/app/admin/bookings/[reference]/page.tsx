import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingDetail } from "@/components/admin/bookings/booking-detail";

export const metadata: Metadata = { title: "Booking | Maqady Admin" };

export default async function AdminBookingPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const code = reference.toUpperCase();
  if (!/^MQ-[2-9A-HJKMNP-Z]{6}$/.test(code)) notFound();
  return <BookingDetail reference={code} />;
}

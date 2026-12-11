import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditBooking } from "@/components/admin/bookings/booking-editor";

export const metadata: Metadata = { title: "Edit booking | Maqady Admin" };

export default async function AdminEditBookingPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const code = reference.toUpperCase();
  if (!/^MQ-[2-9A-HJKMNP-Z]{6}$/.test(code)) notFound();
  return <EditBooking reference={code} />;
}

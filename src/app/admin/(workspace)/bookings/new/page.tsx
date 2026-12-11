import type { Metadata } from "next";
import { NewBooking } from "@/components/admin/bookings/booking-editor";

export const metadata: Metadata = { title: "New booking | Maqady Admin" };

export default function AdminNewBookingPage() {
  return <NewBooking />;
}

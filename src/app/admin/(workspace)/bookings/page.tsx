import type { Metadata } from "next";
import { BookingsList } from "@/components/admin/bookings/bookings-list";

export const metadata: Metadata = { title: "Bookings | Maqady Admin" };

export default function AdminBookingsPage() {
  return <BookingsList />;
}

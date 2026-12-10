import type { Metadata } from "next";
import { AdminShowtimesPage } from "@/components/admin/showtimes/admin-showtimes-page";

export const metadata: Metadata = {
  title: "Showtimes | Maqady Admin",
  description: "Preview the Maqady Cinema showtime schedule.",
};

export default function ShowtimesPage() {
  return <AdminShowtimesPage />;
}

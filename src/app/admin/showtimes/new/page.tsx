import type { Metadata } from "next";
import { AdminShowtimeForm } from "@/components/admin/showtimes/admin-showtime-form";

export const metadata: Metadata = {
  title: "New Showtime | Maqady Admin",
  description: "Preview a proposed Maqady Cinema showtime.",
};

export default function NewShowtimePage() {
  return <AdminShowtimeForm />;
}

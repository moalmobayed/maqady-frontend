import type { Metadata } from "next";
import { TheatersList } from "@/components/admin/theaters/theaters-list";

export const metadata: Metadata = { title: "Theaters & halls | Maqady Admin" };

export default function AdminTheatersPage() {
  return <TheatersList />;
}

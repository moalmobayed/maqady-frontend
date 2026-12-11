import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";

export const metadata: Metadata = {
  title: "Overview | Maqady Admin",
  description: "Administrative overview for Maqady Cinema.",
};

export default function AdminOverviewPage() {
  return <AdminOverview />;
}

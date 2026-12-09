import type { Metadata } from "next";
import { AdminActivityLog } from "@/components/admin/activity/admin-activity-log";

export const metadata: Metadata = {
  title: "Activity Log | Maqady Admin",
  description: "Review recent administrative activity for Maqady Cinema.",
};

export default function AdminActivityLogPage() {
  return <AdminActivityLog />;
}

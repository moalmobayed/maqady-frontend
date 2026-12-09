import type { Metadata } from "next";
import { AdminMessageLog } from "@/components/admin/message-log/admin-message-log";

export const metadata: Metadata = {
  title: "Message Log | Maqady Admin",
  description: "Review email and SMS delivery records for Maqady Cinema.",
};

export default function AdminMessageLogPage() {
  return <AdminMessageLog />;
}

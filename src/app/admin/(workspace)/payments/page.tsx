import type { Metadata } from "next";
import { AdminPayments } from "@/components/admin/payments/admin-payments";

export const metadata: Metadata = {
  title: "Payments | Maqady Admin",
  description: "Review payment transactions and reconciliation information.",
};

export default function AdminPaymentsPage() {
  return <AdminPayments />;
}

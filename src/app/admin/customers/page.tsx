import type { Metadata } from "next";
import { AdminCustomersPage } from "@/components/admin/customers/admin-customers-page";

export const metadata: Metadata = {
  title: "Customers | Maqady Admin",
  description: "Search customer accounts and review account summaries.",
};

export default function AdminCustomersRoutePage() {
  return <AdminCustomersPage />;
}

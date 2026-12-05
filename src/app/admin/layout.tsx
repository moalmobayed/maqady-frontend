import type { ReactNode } from "react";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { requireStaffSession } from "@/lib/auth/route-guard";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireStaffSession();
  return <AdminDashboardShell>{children}</AdminDashboardShell>;
}

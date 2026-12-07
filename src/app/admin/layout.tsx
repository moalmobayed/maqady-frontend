import { Suspense, type ReactNode } from "react";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { AdminOverviewSkeleton } from "@/components/admin/admin-overview-skeleton";
import { requireStaffSession } from "@/lib/auth/route-guard";

async function AuthorizedAdminContent({
  children,
}: {
  children: ReactNode;
}) {
  await requireStaffSession();
  return <AdminDashboardShell>{children}</AdminDashboardShell>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <AuthorizedAdminContent>{children}</AuthorizedAdminContent>
    </Suspense>
  );
}

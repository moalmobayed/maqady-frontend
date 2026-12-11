import type { Metadata } from "next";
import { AdminStaffPage } from "@/components/admin/staff/admin-staff-page";

export const metadata: Metadata = {
  title: "Staff | Maqady Admin",
  description: "Manage staff roles, access, and invitations for Maqady Cinema.",
};

export default function AdminStaffRoutePage() {
  return <AdminStaffPage />;
}

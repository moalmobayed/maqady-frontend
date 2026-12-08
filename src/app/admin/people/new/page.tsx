import type { Metadata } from "next";
import { AdminPersonEditor } from "@/components/admin/people/admin-person-editor";

export const metadata: Metadata = {
  title: "New person | Maqady Admin",
};

export default function NewAdminPersonPage() {
  return <AdminPersonEditor person={null} />;
}

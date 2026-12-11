import type { Metadata } from "next";
import { AdminPeopleDirectory } from "@/components/admin/people/admin-people-directory";

export const metadata: Metadata = {
  title: "People | Maqady Admin",
  description: "Browse the Maqady Cinema actors and crew directory.",
};

export default function AdminPeoplePage() {
  return <AdminPeopleDirectory />;
}

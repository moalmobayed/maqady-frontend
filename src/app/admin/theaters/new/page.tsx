import type { Metadata } from "next";
import { NewTheaterWizard } from "@/components/admin/theaters/new-theater-wizard";

export const metadata: Metadata = { title: "New theater | Maqady Admin" };

export default function NewTheaterPage() {
  return <NewTheaterWizard />;
}

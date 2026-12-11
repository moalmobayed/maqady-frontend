import type { Metadata } from "next";
import { Suspense } from "react";
import { NewTheaterEditor } from "@/components/admin/theaters/new-theater-editor";

export const metadata: Metadata = { title: "New theater | Maqady Admin" };

export default function NewTheaterPage() {
  return (
    <Suspense fallback={<div className="min-h-72 animate-pulse bg-white/[0.03]" />}>
      <NewTheaterEditor />
    </Suspense>
  );
}

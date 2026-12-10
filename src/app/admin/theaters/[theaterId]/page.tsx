import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TheaterDetail } from "@/components/admin/theaters/theater-detail";

export const metadata: Metadata = { title: "Theater | Maqady Admin" };

export default async function AdminTheaterPage({ params }: { params: Promise<{ theaterId: string }> }) {
  const { theaterId } = await params;
  if (!/^[1-9]\d{0,9}$/.test(theaterId)) notFound();
  return (
    <Suspense>
      <TheaterDetail theaterId={Number(theaterId)} />
    </Suspense>
  );
}

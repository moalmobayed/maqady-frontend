import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HallLayoutEditor } from "@/components/admin/theaters/hall-layout-editor";

export const metadata: Metadata = { title: "Hall layout | Maqady Admin" };

export default async function HallLayoutPage({
  params,
}: {
  params: Promise<{ theaterId: string; hallId: string }>;
}) {
  const { theaterId, hallId } = await params;
  if (!/^[1-9]\d{0,9}$/.test(theaterId) || !/^[1-9]\d{0,9}$/.test(hallId)) notFound();
  return <HallLayoutEditor theaterId={Number(theaterId)} hallId={Number(hallId)} />;
}

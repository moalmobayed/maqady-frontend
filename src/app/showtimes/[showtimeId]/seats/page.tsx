import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeatSelectionPage } from "@/components/booking/seat-selection-page";

export const metadata: Metadata = {
  title: "Choose Your Seats | Maqady",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ showtimeId: string }> };

export default async function SeatSelectionRoute({ params }: Props) {
  const { showtimeId } = await params;
  if (!/^[1-9]\d*$/.test(showtimeId) || !Number.isSafeInteger(Number(showtimeId))) {
    notFound();
  }
  return <SeatSelectionPage showtimeId={Number(showtimeId)} />;
}

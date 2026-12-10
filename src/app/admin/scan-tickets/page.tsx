import type { Metadata } from "next";
import { ScanTickets } from "@/components/admin/scans/scan-tickets";

export const metadata: Metadata = { title: "Scan tickets | Maqady Admin" };

export default function AdminScanTicketsPage() {
  return <ScanTickets />;
}

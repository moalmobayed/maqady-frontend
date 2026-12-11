import type { Metadata } from "next";
import { TicketLinkPage } from "@/components/booking/ticket-link-page";
import { tokenParam } from "@/lib/auth/link-token";

export const metadata: Metadata = {
  title: "Your Ticket | Maqady",
  description: "Your Maqady Cinema ticket and its QR code.",
  robots: { index: false, follow: false },
  // The token is the ticket itself: never pass it on to another site.
  referrer: "no-referrer",
};

/** The QR link of the tickets email and SMS (`/ticket?token=<QR payload>`). */
export default async function TicketPage({ searchParams }: PageProps<"/ticket">) {
  const token = tokenParam((await searchParams).token);
  return <TicketLinkPage token={token} />;
}

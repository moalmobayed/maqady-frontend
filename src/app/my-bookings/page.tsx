import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MyBookingsPage } from "@/components/profile/my-bookings-page";
import { customerAccessToken } from "@/lib/booking/server";

export const metadata: Metadata = {
  title: "My Bookings | Maqady",
  description: "Your upcoming and past Maqady Cinema bookings.",
  robots: { index: false, follow: false },
};

export default async function MyBookingsRoute() {
  if (!(await customerAccessToken())) redirect("/login?returnTo=%2Fmy-bookings");
  return <MyBookingsPage />;
}

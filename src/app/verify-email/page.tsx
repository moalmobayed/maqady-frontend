import type { Metadata } from "next";
import { VerifyEmail } from "@/components/auth/verify-email";
import { tokenParam } from "@/lib/auth/link-token";

export const metadata: Metadata = {
  title: "Verify Email | Maqady",
  description: "Confirm the email address of your Maqady account.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** The page the verification email links to (`/verify-email?token=…`). */
export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const token = tokenParam((await searchParams).token);
  return <VerifyEmail token={token} />;
}

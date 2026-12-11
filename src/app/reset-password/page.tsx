import type { Metadata } from "next";
import { SetPasswordForm } from "@/components/auth/set-password-form";
import { tokenParam } from "@/lib/auth/link-token";

export const metadata: Metadata = {
  title: "Set a New Password | Maqady",
  description: "Choose a new password for your Maqady account.",
  robots: { index: false, follow: false },
  // The link's token must not leak to other sites through the Referer header.
  referrer: "no-referrer",
};

/** The page the password-reset email links to (`/reset-password?token=…`). */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const token = tokenParam((await searchParams).token);
  return <SetPasswordForm audience="customer" token={token} />;
}

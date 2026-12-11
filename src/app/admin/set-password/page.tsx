import type { Metadata } from "next";
import { SetPasswordForm } from "@/components/auth/set-password-form";
import { tokenParam } from "@/lib/auth/link-token";

export const metadata: Metadata = {
  title: "Set Your Password | Maqady Admin",
  description: "Choose the password for your Maqady staff account.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * The staff invite and staff password-reset emails link here (`/admin/set-password?token=…`).
 * It sits outside the `(workspace)` group, so it opens without a staff session.
 */
export default async function StaffSetPasswordPage({ searchParams }: PageProps<"/admin/set-password">) {
  const token = tokenParam((await searchParams).token);
  return <SetPasswordForm audience="staff" token={token} />;
}

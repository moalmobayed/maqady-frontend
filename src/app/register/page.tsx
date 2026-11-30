import type { Metadata } from "next";
import { AccountAccessForm } from "@/components/auth/account-access-form";
import { redirectAuthenticatedUser } from "@/lib/auth/route-guard";

export const metadata: Metadata = {
  title: "Create Account | Maqady",
  description: "Create a Maqady Cinema account.",
};

export default async function RegisterPage() {
  await redirectAuthenticatedUser();
  return <AccountAccessForm mode="create-account" />;
}

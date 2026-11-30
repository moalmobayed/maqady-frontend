import type { Metadata } from "next";
import { AccountAccessForm } from "@/components/auth/account-access-form";
import { redirectAuthenticatedUser } from "@/lib/auth/route-guard";

export const metadata: Metadata = {
  title: "Sign In | Maqady",
  description: "Sign in to your Maqady Cinema account.",
};

export default async function LoginPage() {
  await redirectAuthenticatedUser();
  return <AccountAccessForm mode="sign-in" />;
}

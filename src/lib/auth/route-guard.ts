import "server-only";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profile/service";

export async function redirectAuthenticatedUser(): Promise<void> {
  const profile = await getCurrentProfile();
  if (!profile.ok) return;

  redirect("/");
}

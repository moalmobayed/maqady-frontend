import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ACCESS_TOKEN_COOKIE,
  ACCOUNT_KIND_COOKIE,
  isAccountKind,
} from "@/lib/auth/session-tokens";
import { getCurrentProfile } from "@/lib/profile/service";

export async function redirectAuthenticatedUser(): Promise<void> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) return;

  const kind = cookieStore.get(ACCOUNT_KIND_COOKIE)?.value;
  if (isAccountKind(kind)) {
    redirect(kind === "staff" ? "/admin" : "/");
  }

  const profile = await getCurrentProfile();
  if (!profile.ok) return;

  redirect("/");
}

export async function requireStaffSession(): Promise<void> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  const storedKind = cookieStore.get(ACCOUNT_KIND_COOKIE)?.value;

  if (!accessToken) {
    redirect("/login?returnTo=%2Fadmin");
  }
  if (isAccountKind(storedKind)) {
    if (storedKind === "staff") return;
    redirect("/");
  }

  const profile = await getCurrentProfile();
  if (profile.ok) redirect("/");

  redirect("/login?returnTo=%2Fadmin");
}

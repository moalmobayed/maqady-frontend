import { cookies } from "next/headers";
import { authJson } from "@/lib/auth/http";
import {
  ACCESS_TOKEN_COOKIE,
  ACCOUNT_KIND_COOKIE,
} from "@/lib/auth/session-tokens";
import { getCurrentProfile } from "@/lib/profile/service";

export async function GET() {
  const cookieStore = await cookies();
  if (!cookieStore.has(ACCESS_TOKEN_COOKIE)) {
    return authJson({ authenticated: false, kind: null });
  }

  if (cookieStore.get(ACCOUNT_KIND_COOKIE)?.value === "staff") {
    return authJson({ authenticated: true, kind: "staff" });
  }

  const result = await getCurrentProfile();
  if (result.ok) {
    return authJson({
      authenticated: true,
      kind: "customer",
      email: result.customer.email,
      emailVerified: result.customer.emailVerified,
    });
  }
  if (result.kind === "unauthenticated") {
    return authJson({ authenticated: false, kind: null });
  }

  return authJson({ message: result.message }, 503);
}

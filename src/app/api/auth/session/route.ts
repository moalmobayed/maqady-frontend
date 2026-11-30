import { authJson } from "@/lib/auth/http";
import { getCurrentProfile } from "@/lib/profile/service";

export async function GET() {
  const result = await getCurrentProfile();
  if (result.ok) return authJson({ authenticated: true });
  if (result.kind === "unauthenticated") {
    return authJson({ authenticated: false });
  }

  return authJson({ message: result.message }, 503);
}

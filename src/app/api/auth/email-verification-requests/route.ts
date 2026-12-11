import { authJson } from "@/lib/auth/http";
import { forwardLinkRequest, linkError } from "@/lib/auth/account-links";
import { customerAccessToken } from "@/lib/booking/server";

/** "Resend verification email" for the signed-in customer. */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return authJson({ message: "This request could not be verified. Please try again." }, 403);
  }
  const accessToken = await customerAccessToken();
  if (!accessToken) return linkError("UNAUTHENTICATED", 401);
  return forwardLinkRequest("auth/email-verification-requests", undefined, accessToken);
}

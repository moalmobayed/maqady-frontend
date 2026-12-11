import { readAuthRequestBody } from "@/lib/auth/http";
import { forwardLinkRequest, isLinkToken, linkError } from "@/lib/auth/account-links";

/** Verify the email with the emailed `/verify-email?token=` link; no sign-in needed. */
export async function POST(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const { token } = parsed.body;
  if (!isLinkToken(token)) return linkError("INVALID_TOKEN", 400);
  return forwardLinkRequest("auth/email-verifications", { token });
}

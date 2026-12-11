import { readAuthRequestBody } from "@/lib/auth/http";
import { forwardLinkRequest, isAllowedPassword, isLinkToken, linkError } from "@/lib/auth/account-links";

/** Set a new customer password with the emailed `/reset-password?token=` link. */
export async function POST(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const { token, password } = parsed.body;
  if (!isLinkToken(token)) return linkError("INVALID_TOKEN", 400);
  if (typeof password !== "string" || !isAllowedPassword(password)) {
    return linkError("VALIDATION_FAILED", 400);
  }
  return forwardLinkRequest("auth/password-resets", { token, password });
}

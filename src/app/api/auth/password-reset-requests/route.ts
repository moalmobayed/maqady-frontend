import { authJson, isValidEmail, readAuthRequestBody } from "@/lib/auth/http";
import { requestPasswordResets } from "@/lib/auth/account-links";

/** Forgot password: asks the API to email a reset link, for a customer or a staff account. */
export async function POST(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const email = typeof parsed.body.email === "string" ? parsed.body.email.trim() : "";
  if (!isValidEmail(email)) {
    return authJson(
      { error: { code: "VALIDATION_FAILED", message: "Enter a valid email address.", details: null } },
      400,
    );
  }
  return requestPasswordResets(email);
}

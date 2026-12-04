import { authJson, isValidEmail, readAuthRequestBody } from "@/lib/auth/http";
import { requestAuthSession } from "@/lib/auth/service";
import { setAuthSessionCookies } from "@/lib/auth/session-cookies";

export async function POST(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const email =
    typeof parsed.body.email === "string" ? parsed.body.email.trim() : "";
  const password =
    typeof parsed.body.password === "string" ? parsed.body.password : "";
  const rememberMe = parsed.body.rememberMe === true;

  if (!isValidEmail(email) || password.length === 0 || password.length > 1024) {
    return authJson(
      { message: "Enter a valid email and password." },
      400,
    );
  }

  const result = await requestAuthSession("session", {
    email,
    password,
    rememberMe,
  });
  if (!result.ok) {
    return authJson({ message: result.message }, result.status);
  }

  const { session } = result;
  await setAuthSessionCookies(session, rememberMe);
  return authJson({
    kind: session.kind,
    fullName: session.kind === "staff" ? session.staff.fullName : session.customer.fullName,
  });
}

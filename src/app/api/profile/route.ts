import { authJson, readAuthRequestBody } from "@/lib/auth/http";
import { updateCurrentProfile } from "@/lib/profile/service";

export async function PATCH(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const fullName =
    typeof parsed.body.fullName === "string" ? parsed.body.fullName.trim() : "";

  if (fullName.length < 2 || fullName.length > 100) {
    return authJson({ message: "Enter a valid full name." }, 400);
  }

  const result = await updateCurrentProfile({ fullName });
  if (!result.ok) {
    return authJson({ message: result.message }, result.status);
  }

  return authJson({ customer: result.customer });
}

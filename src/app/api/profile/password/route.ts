import { authJson, readAuthRequestBody } from "@/lib/auth/http";
import { updateCurrentPassword } from "@/lib/profile/service";

export async function PUT(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const currentPassword =
    typeof parsed.body.currentPassword === "string"
      ? parsed.body.currentPassword
      : "";
  const newPassword =
    typeof parsed.body.newPassword === "string" ? parsed.body.newPassword : "";

  if (
    currentPassword.length === 0 ||
    currentPassword.length > 1024 ||
    newPassword.length < 8 ||
    newPassword.length > 1024
  ) {
    return authJson(
      { message: "Enter your current password and a new password of at least 8 characters." },
      400,
    );
  }

  const result = await updateCurrentPassword({ currentPassword, newPassword });
  if (!result.ok) {
    return authJson({ message: result.message }, result.status);
  }

  return authJson({ message: "Password updated." });
}

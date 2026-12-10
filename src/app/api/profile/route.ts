import { authJson, readAuthRequestBody } from "@/lib/auth/http";
import { updateCurrentProfile } from "@/lib/profile/service";

/** An international number (+201012345678) or an Egyptian mobile as typed locally (01012345678). */
const PHONE_PATTERN = /^(\+[1-9][0-9]{7,14}|01[0125][0-9]{8})$/;

export async function PATCH(request: Request) {
  const parsed = await readAuthRequestBody(request);
  if (!parsed.ok) return parsed.response;

  const fullName =
    typeof parsed.body.fullName === "string" ? parsed.body.fullName.trim() : "";

  if (fullName.length < 2 || fullName.length > 100) {
    return authJson({ message: "Enter a valid full name." }, 400);
  }

  const rawPhone = parsed.body.phone;
  if (rawPhone !== undefined && rawPhone !== null && typeof rawPhone !== "string") {
    return authJson({ message: "Enter a valid phone number." }, 400);
  }
  const typedPhone = typeof rawPhone === "string" ? rawPhone.replace(/[\s-]/g, "") : "";
  if (typedPhone && !PHONE_PATTERN.test(typedPhone)) {
    return authJson(
      { message: "Enter a mobile number such as 01012345678 or +201012345678." },
      400,
    );
  }

  const result = await updateCurrentProfile({ fullName, phone: typedPhone || null });
  if (!result.ok) {
    return authJson({ message: result.message }, result.status);
  }

  return authJson({ customer: result.customer });
}

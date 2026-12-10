import {
  createAdminStaff,
  getAdminStaffPage,
} from "@/lib/admin/staff/service";
import { pickListParams } from "@/lib/admin/list-query";
import { parseAdminStaffCreatePayload } from "@/lib/admin/staff/payload-validation";
import {
  toAdminStaffPage,
  toAdminStaffRecord,
} from "@/lib/admin/staff/response-mappers";

export async function GET(request: Request) {
  const picked = pickListParams(new URL(request.url).searchParams, ["role", "status"]);
  if (!picked.ok) {
    return Response.json({ message: picked.message }, { status: 400 });
  }

  const result = await getAdminStaffPage(picked.params);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(toAdminStaffPage(result.data), {
    headers: { "cache-control": "no-store" },
  });
}

export async function POST(request: Request) {
  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey || idempotencyKey.length > 200) {
    return Response.json(
      { message: "Provide a valid Idempotency-Key header." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON staff payload." },
      { status: 400 },
    );
  }

  const payload = parseAdminStaffCreatePayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide a valid name, email address, and staff role." },
      { status: 400 },
    );
  }

  const result = await createAdminStaff(payload, idempotencyKey);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(toAdminStaffRecord(result.data), {
    status: 201,
    headers: { "cache-control": "no-store" },
  });
}

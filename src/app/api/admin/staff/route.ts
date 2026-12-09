import {
  createAdminStaff,
  getAdminStaffPage,
} from "@/lib/admin/staff/service";
import { parseAdminStaffCreatePayload } from "@/lib/admin/staff/payload-validation";
import {
  toAdminStaffPage,
  toAdminStaffRecord,
} from "@/lib/admin/staff/response-mappers";

export async function GET(request: Request) {
  const cursors = new URL(request.url).searchParams.getAll("cursor");
  if (cursors.length > 1 || (cursors.length === 1 && !cursors[0].trim())) {
    return Response.json(
      { message: "Provide at most one non-empty cursor." },
      { status: 400 },
    );
  }

  const result = await getAdminStaffPage(cursors[0]);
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

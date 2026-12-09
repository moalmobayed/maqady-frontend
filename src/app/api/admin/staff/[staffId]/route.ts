import { updateAdminStaff } from "@/lib/admin/staff/service";
import { parseAdminStaffUpdatePayload } from "@/lib/admin/staff/payload-validation";
import { toAdminStaffRecord } from "@/lib/admin/staff/response-mappers";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ staffId: string }> },
) {
  const { staffId } = await params;
  if (!/^[1-9]\d*$/.test(staffId)) {
    return Response.json(
      { message: "Provide a valid staff id." },
      { status: 400 },
    );
  }

  const id = Number(staffId);
  if (!Number.isSafeInteger(id)) {
    return Response.json(
      { message: "Provide a valid staff id." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON staff update." },
      { status: 400 },
    );
  }

  const payload = parseAdminStaffUpdatePayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide a valid staff role and status." },
      { status: 400 },
    );
  }

  const result = await updateAdminStaff(id, payload);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }
  if (result.data.id !== id) {
    console.error("Admin staff update response returned a different staff id.");
    return Response.json(
      { message: "The staff service returned incomplete information." },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }

  return Response.json(toAdminStaffRecord(result.data), {
    headers: { "cache-control": "no-store" },
  });
}

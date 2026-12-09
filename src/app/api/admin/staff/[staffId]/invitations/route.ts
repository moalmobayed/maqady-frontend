import { resendAdminStaffInvitation } from "@/lib/admin/staff/service";
import { toAdminStaffInvitation } from "@/lib/admin/staff/response-mappers";

export async function POST(
  _request: Request,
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

  const result = await resendAdminStaffInvitation(id);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }
  if (result.data.staffUserId !== id) {
    console.error("Admin staff invitation response returned a different staff id.");
    return Response.json(
      { message: "The staff service returned incomplete invitation details." },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }

  return Response.json(toAdminStaffInvitation(result.data), {
    headers: { "cache-control": "no-store" },
  });
}

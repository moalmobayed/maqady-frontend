import { getAdminActivity } from "@/lib/admin/activity/service";
import { pickListParams } from "@/lib/admin/list-query";

const FILTERS = ["staffUserId", "actorKind", "entityType", "entityId", "action", "dateFrom", "dateTo"] as const;

export async function GET(request: Request) {
  const picked = pickListParams(new URL(request.url).searchParams, FILTERS);
  if (!picked.ok) {
    return Response.json({ message: picked.message }, { status: 400 });
  }

  const result = await getAdminActivity(picked.params);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(result.data, {
    headers: { "cache-control": "no-store" },
  });
}

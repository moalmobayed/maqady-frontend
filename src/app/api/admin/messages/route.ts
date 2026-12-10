import { pickListParams } from "@/lib/admin/list-query";
import { getAdminMessagesPage } from "@/lib/admin/message-log/service";

export async function GET(request: Request) {
  const picked = pickListParams(new URL(request.url).searchParams, ["channel", "status", "from", "to"]);
  if (!picked.ok) {
    return Response.json({ message: picked.message }, { status: 400 });
  }

  const result = await getAdminMessagesPage(picked.params);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(
    {
      items: result.data.items.map((item) => ({
        id: item.id,
        channel: item.channel,
        template: item.template,
        recipient: item.recipient,
        subject: item.subject,
        status: item.status,
        attempts: item.attempts,
        lastErrorCode: item.lastErrorCode,
        nextAttemptAt: item.nextAttemptAt,
        sentAt: item.sentAt,
        related: item.related,
        createdAt: item.createdAt,
      })),
      nextCursor: result.data.nextCursor,
      total: result.data.total,
      page: result.data.page,
      pageSize: result.data.pageSize,
      totalPages: result.data.totalPages,
    },
    { headers: { "cache-control": "no-store" } },
  );
}

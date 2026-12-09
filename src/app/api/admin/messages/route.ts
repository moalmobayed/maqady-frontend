import { getAdminMessagesPage } from "@/lib/admin/message-log/service";

export async function GET(request: Request) {
  const cursors = new URL(request.url).searchParams.getAll("cursor");
  if (cursors.length > 1 || (cursors.length === 1 && !cursors[0].trim())) {
    return Response.json(
      { message: "Provide at most one non-empty cursor." },
      { status: 400 },
    );
  }

  const result = await getAdminMessagesPage(cursors[0]);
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
    },
    { headers: { "cache-control": "no-store" } },
  );
}

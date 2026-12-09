import { getAdminMessageById } from "@/lib/admin/message-log/service";
import { redactMessageLinks } from "@/lib/admin/message-log/sanitize";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ messageId: string }> },
) {
  const { messageId } = await params;
  if (!/^[1-9]\d*$/.test(messageId)) {
    return Response.json(
      { message: "Provide a valid message id." },
      { status: 400 },
    );
  }

  const id = Number(messageId);
  if (!Number.isSafeInteger(id)) {
    return Response.json(
      { message: "Provide a valid message id." },
      { status: 400 },
    );
  }

  const result = await getAdminMessageById(id);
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
      id: result.data.id,
      channel: result.data.channel,
      template: result.data.template,
      recipient: result.data.recipient,
      subject: result.data.subject,
      status: result.data.status,
      attempts: result.data.attempts,
      lastErrorCode: result.data.lastErrorCode,
      nextAttemptAt: result.data.nextAttemptAt,
      sentAt: result.data.sentAt,
      related: result.data.related,
      createdAt: result.data.createdAt,
      bodyText: redactMessageLinks(result.data.bodyText),
      updatedAt: result.data.updatedAt,
    },
    { headers: { "cache-control": "no-store" } },
  );
}

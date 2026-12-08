import {
  deleteAdminPerson,
  updateAdminPerson,
} from "@/lib/admin/people/service";
import {
  isValidHttpUrl,
  parseAdminPersonUpdatePayload,
} from "@/lib/admin/people/payload-validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ personId: string }> },
) {
  const { personId } = await params;
  const id = Number(personId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ message: "Provide a valid person id." }, { status: 400 });
  }

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
  if (!idempotencyKey || idempotencyKey.length > 128) {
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
      { message: "Provide a valid JSON person payload." },
      { status: 400 },
    );
  }

  if (isRecord(body)) {
    const urlFields = [
      ["instagramUrl", "Instagram"],
      ["imdbUrl", "IMDb"],
      ["websiteUrl", "Website"],
    ] as const;
    for (const [field, label] of urlFields) {
      const value = body[field];
      if (
        typeof value === "string" &&
        value.trim() &&
        !isValidHttpUrl(value.trim())
      ) {
        return Response.json(
          {
            message: `${label} must be a plain HTTP(S) URL, not Markdown link text.`,
          },
          { status: 400 },
        );
      }
    }
  }

  const payload = parseAdminPersonUpdatePayload(body);
  if (!payload) {
    return Response.json(
      {
        message:
          "Provide a valid name, at least one role, and valid person details.",
      },
      { status: 400 },
    );
  }

  const result = await updateAdminPerson(id, payload, idempotencyKey);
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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ personId: string }> },
) {
  const { personId } = await params;
  const id = Number(personId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ message: "Provide a valid person id." }, { status: 400 });
  }

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
  if (!idempotencyKey || idempotencyKey.length > 128) {
    return Response.json(
      { message: "Provide a valid Idempotency-Key header." },
      { status: 400 },
    );
  }

  const result = await deleteAdminPerson(id, idempotencyKey);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return new Response(null, {
    status: 204,
    headers: { "cache-control": "no-store" },
  });
}

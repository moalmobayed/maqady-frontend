import { replaceAdminPersonCredits } from "@/lib/admin/people/service";
import { parseAdminPersonCreditsPayload } from "@/lib/admin/people/payload-validation";

const UUID_PATTERN =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ personId: string }>;
};

/** Replaces the person's whole filmography (`replacePersonCredits`). */
export async function PUT(request: Request, { params }: RouteContext) {
  const { personId } = await params;
  if (!/^[1-9]\d*$/.test(personId) || !Number.isSafeInteger(Number(personId))) {
    return Response.json({ message: "Invalid person ID." }, { status: 400 });
  }

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim() ?? "";
  if (!UUID_PATTERN.test(idempotencyKey)) {
    return Response.json(
      { message: "Provide a valid UUID in the Idempotency-Key header." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON credits payload." },
      { status: 400 },
    );
  }

  const payload = parseAdminPersonCreditsPayload(body);
  if (!payload) {
    return Response.json(
      {
        message:
          "Provide up to 200 credits, each with a movie and role once; a character name only for actor or voice credits (max 120 characters).",
      },
      { status: 400 },
    );
  }

  const result = await replaceAdminPersonCredits(
    Number(personId),
    payload,
    idempotencyKey,
  );
  if (!result.ok) {
    return Response.json(
      {
        message: result.message,
        ...(result.code ? { code: result.code } : {}),
      },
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

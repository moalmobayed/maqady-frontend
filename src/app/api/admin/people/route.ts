import {
  createAdminPerson,
  getAdminPeople,
} from "@/lib/admin/people/service";
import {
  isValidHttpUrl,
  parseAdminPersonCreatePayload,
} from "@/lib/admin/people/payload-validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Page-mode and filter params passed on to `GET /admin/people`. */
const PAGE_QUERY_KEYS = ["page", "pageSize", "sort", "order", "q", "roleGroup"] as const;

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const cursors = searchParams.getAll("cursor");
  if (cursors.length > 1 || (cursors.length === 1 && !cursors[0].trim())) {
    return Response.json(
      { message: "Provide at most one non-empty cursor." },
      { status: 400 },
    );
  }

  let pageQuery: Record<string, string> | undefined;
  if (searchParams.has("page")) {
    if (cursors.length > 0) {
      return Response.json(
        { message: "Ask for a page number or a cursor, not both." },
        { status: 400 },
      );
    }
    pageQuery = {};
    for (const key of PAGE_QUERY_KEYS) {
      const value = searchParams.get(key)?.trim();
      if (value) pageQuery[key] = value;
    }
  }

  const result = await getAdminPeople(cursors[0], pageQuery);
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

export async function POST(request: Request) {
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

  const payload = parseAdminPersonCreatePayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide a valid name, at least one role, and valid person details." },
      { status: 400 },
    );
  }

  const result = await createAdminPerson(payload, idempotencyKey);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(result.person, {
    status: 201,
    headers: { "cache-control": "no-store" },
  });
}

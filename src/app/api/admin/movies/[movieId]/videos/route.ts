import { createAdminMovieVideo } from "@/lib/admin/movies/service";
import type {
  AdminMovieVideoCreatePayload,
  AdminMovieVideoKind,
} from "@/lib/admin/movies/types";

const idempotencyKeyPattern =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const allowedFields = new Set([
  "url",
  "title",
  "kind",
  "durationSeconds",
]);

type RouteContext = {
  params: Promise<{ movieId: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isVideoKind(value: unknown): value is AdminMovieVideoKind {
  return (
    value === "trailer" ||
    value === "teaser" ||
    value === "clip" ||
    value === "featurette"
  );
}

function isYouTubeUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "youtube.com" ||
        url.hostname === "www.youtube.com" ||
        url.hostname === "youtu.be")
    );
  } catch {
    return false;
  }
}

function parseVideoPayload(value: unknown): AdminMovieVideoCreatePayload | null {
  if (!isRecord(value) || !Object.keys(value).every((field) => allowedFields.has(field))) {
    return null;
  }

  const body = value;
  if (
    typeof body.url !== "string" ||
    !body.url.trim() ||
    !isYouTubeUrl(body.url.trim()) ||
    typeof body.title !== "string" ||
    !body.title.trim() ||
    !isVideoKind(body.kind) ||
    typeof body.durationSeconds !== "number" ||
    !Number.isSafeInteger(body.durationSeconds) ||
    body.durationSeconds <= 0
  ) {
    return null;
  }

  return {
    url: body.url.trim(),
    title: body.title.trim(),
    kind: body.kind,
    durationSeconds: body.durationSeconds,
  };
}

export async function POST(request: Request, { params }: RouteContext) {
  const { movieId } = await params;
  if (!/^[1-9]\d*$/.test(movieId) || !Number.isSafeInteger(Number(movieId))) {
    return Response.json({ message: "Invalid movie ID." }, { status: 400 });
  }

  const idempotencyKey =
    request.headers.get("Idempotency-Key")?.trim() ?? "";
  if (!idempotencyKeyPattern.test(idempotencyKey)) {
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
      { message: "Provide a valid JSON video payload." },
      { status: 400 },
    );
  }

  const payload = parseVideoPayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide a valid YouTube URL, title, type, and duration." },
      { status: 400 },
    );
  }

  const result = await createAdminMovieVideo(
    Number(movieId),
    payload,
    idempotencyKey,
  );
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
    status: 201,
    headers: { "cache-control": "no-store" },
  });
}

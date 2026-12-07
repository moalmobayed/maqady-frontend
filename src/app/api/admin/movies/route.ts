import {
  archiveAdminMovies,
  createAdminMovie,
  getAdminMovies,
} from "@/lib/admin/movies/service";
import { parseAdminMoviePayload } from "@/lib/admin/movies/payload-validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const cursors = searchParams.getAll("cursor");
  if (cursors.length > 1 || (cursors.length === 1 && !cursors[0].trim())) {
    return Response.json(
      { message: "Provide at most one non-empty cursor." },
      { status: 400 },
    );
  }

  const result = await getAdminMovies(cursors[0]);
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
      { message: "Provide a valid JSON movie payload." },
      { status: 400 },
    );
  }

  const payload = parseAdminMoviePayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide all required movie details with valid values." },
      { status: 400 },
    );
  }

  const result = await createAdminMovie(payload, idempotencyKey);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(result.movie, {
    status: 201,
    headers: { "cache-control": "no-store" },
  });
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON archive payload." },
      { status: 400 },
    );
  }

  if (
    !isRecord(body) ||
    Object.keys(body).length !== 2 ||
    !Object.hasOwn(body, "movieIds") ||
    !Object.hasOwn(body, "status") ||
    body.status !== "archived" ||
    !Array.isArray(body.movieIds) ||
    body.movieIds.length === 0 ||
    !body.movieIds.every(
      (movieId) =>
        typeof movieId === "number" &&
        Number.isSafeInteger(movieId) &&
        movieId > 0,
    )
  ) {
    return Response.json(
      { message: "Provide movie IDs and the archived status." },
      { status: 400 },
    );
  }

  const result = await archiveAdminMovies(body.movieIds);
  if (!result.ok) {
    return Response.json(
      {
        message: result.message,
        ...(result.code ? { code: result.code } : {}),
        ...(result.missingIds
          ? { details: { missingIds: result.missingIds } }
          : {}),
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

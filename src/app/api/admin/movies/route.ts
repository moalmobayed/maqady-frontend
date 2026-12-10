import {
  archiveAdminMovies,
  createAdminMovie,
  getAdminMovies,
} from "@/lib/admin/movies/service";
import { parseAdminMoviePayload } from "@/lib/admin/movies/payload-validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Page-mode and filter params passed on to `GET /admin/movies`. */
const PAGE_QUERY_KEYS = ["page", "pageSize", "sort", "order", "q", "status"] as const;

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

  const result = await getAdminMovies(cursors[0], pageQuery);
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
        error: {
          code: result.code ?? null,
          message: result.message,
          details: result.missingIds ? { missingIds: result.missingIds } : null,
        },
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

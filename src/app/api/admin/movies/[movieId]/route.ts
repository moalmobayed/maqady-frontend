import {
  deleteAdminMovie,
  getAdminMovieDetails,
  updateAdminMovie,
} from "@/lib/admin/movies/service";
import { parseAdminMovieUpdatePayload } from "@/lib/admin/movies/payload-validation";

type RouteContext = {
  params: Promise<{ movieId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { movieId } = await params;
  const result = await getAdminMovieDetails(movieId);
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
    headers: { "cache-control": "no-store" },
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { movieId } = await params;
  const numericMovieId = Number(movieId);
  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericMovieId)
  ) {
    return Response.json({ message: "Invalid movie ID." }, { status: 400 });
  }

  const result = await deleteAdminMovie(numericMovieId);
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

export async function PATCH(request: Request, { params }: RouteContext) {
  const { movieId } = await params;
  const numericMovieId = Number(movieId);
  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericMovieId)
  ) {
    return Response.json({ message: "Invalid movie ID." }, { status: 400 });
  }

  const idempotencyHeader = request.headers.get("Idempotency-Key");
  const idempotencyKey = idempotencyHeader?.trim();
  if (
    idempotencyHeader !== null &&
    (!idempotencyKey || idempotencyKey.length > 128)
  ) {
    return Response.json(
      { message: "Provide a valid Idempotency-Key header when using one." },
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

  const payload = parseAdminMovieUpdatePayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide valid movie update fields." },
      { status: 400 },
    );
  }

  const result = await updateAdminMovie(
    numericMovieId,
    payload,
    idempotencyKey,
  );
  if (!result.ok) {
    return Response.json(
      {
        message: result.message,
        ...(result.code ? { code: result.code } : {}),
        ...(result.details !== undefined ? { details: result.details } : {}),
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

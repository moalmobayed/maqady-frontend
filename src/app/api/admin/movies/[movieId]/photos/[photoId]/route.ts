import {
  deleteAdminMoviePhoto,
  updateAdminMoviePhoto,
} from "@/lib/admin/movies/service";
import type { AdminMoviePhotoUpdatePayload } from "@/lib/admin/movies/types";

type RouteContext = {
  params: Promise<{ movieId: string; photoId: string }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const { movieId, photoId } = await params;
  const numericMovieId = Number(movieId);
  const numericPhotoId = Number(photoId);

  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericMovieId) ||
    !/^[1-9]\d*$/.test(photoId) ||
    !Number.isSafeInteger(numericPhotoId)
  ) {
    return Response.json(
      { message: "Invalid movie or photo ID." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON photo payload." },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return Response.json(
      { message: "Provide a valid photo update payload." },
      { status: 400 },
    );
  }

  const record = body as Record<string, unknown>;
  const allowed = new Set(["kind", "caption", "position", "isBackdrop"]);
  if (
    Object.keys(record).length === 0 ||
    Object.keys(record).some((key) => !allowed.has(key))
  ) {
    return Response.json(
      { message: "Provide supported photo update fields." },
      { status: 400 },
    );
  }

  const payload: AdminMoviePhotoUpdatePayload = {};
  if (Object.hasOwn(record, "kind")) {
    if (
      record.kind !== "still" &&
      record.kind !== "behind_the_scenes"
    ) {
      return Response.json(
        { message: "Provide a supported photo kind." },
        { status: 400 },
      );
    }
    payload.kind = record.kind;
  }
  if (Object.hasOwn(record, "caption")) {
    if (
      record.caption !== null &&
      (typeof record.caption !== "string" ||
        record.caption.length > 200)
    ) {
      return Response.json(
        { message: "Photo captions must be 200 characters or fewer." },
        { status: 400 },
      );
    }
    payload.caption =
      typeof record.caption === "string" && record.caption.trim()
        ? record.caption.trim()
        : null;
  }
  if (Object.hasOwn(record, "position")) {
    if (
      typeof record.position !== "number" ||
      !Number.isSafeInteger(record.position) ||
      record.position < 0
    ) {
      return Response.json(
        { message: "Photo position must be a non-negative integer." },
        { status: 400 },
      );
    }
    payload.position = record.position;
  }
  if (Object.hasOwn(record, "isBackdrop")) {
    if (typeof record.isBackdrop !== "boolean") {
      return Response.json(
        { message: "isBackdrop must be a boolean." },
        { status: 400 },
      );
    }
    payload.isBackdrop = record.isBackdrop;
  }

  const result = await updateAdminMoviePhoto(
    numericMovieId,
    numericPhotoId,
    payload,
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
    headers: { "cache-control": "no-store" },
  });
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  const { movieId, photoId } = await params;
  const numericMovieId = Number(movieId);
  const numericPhotoId = Number(photoId);

  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericMovieId) ||
    !/^[1-9]\d*$/.test(photoId) ||
    !Number.isSafeInteger(numericPhotoId)
  ) {
    return Response.json(
      { message: "Invalid movie or photo ID." },
      { status: 400 },
    );
  }

  const result = await deleteAdminMoviePhoto(numericMovieId, numericPhotoId);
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

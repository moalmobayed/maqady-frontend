import {
  deleteAdminMovieVideo,
  updateAdminMovieVideo,
} from "@/lib/admin/movies/service";
import type { AdminMovieVideoUpdatePayload } from "@/lib/admin/movies/types";

type RouteContext = {
  params: Promise<{ movieId: string; videoId: string }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteContext,
) {
  const { movieId, videoId } = await params;
  const numericMovieId = Number(movieId);
  const numericVideoId = Number(videoId);

  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericMovieId) ||
    !/^[1-9]\d*$/.test(videoId) ||
    !Number.isSafeInteger(numericVideoId)
  ) {
    return Response.json(
      { message: "Invalid movie or video ID." },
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

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return Response.json(
      { message: "Provide a valid video update payload." },
      { status: 400 },
    );
  }

  const record = body as Record<string, unknown>;
  const allowed = new Set(["url", "title", "kind", "durationSeconds", "position"]);
  const keys = Object.keys(record);
  if (keys.length === 0 || keys.some((key) => !allowed.has(key))) {
    return Response.json(
      { message: "Send url, title, kind, durationSeconds or position to update a video." },
      { status: 400 },
    );
  }

  const payload: AdminMovieVideoUpdatePayload = {};
  if (Object.hasOwn(record, "url")) {
    if (typeof record.url !== "string" || !record.url.trim() || record.url.length > 2048) {
      return Response.json({ message: "Enter a YouTube link." }, { status: 400 });
    }
    payload.url = record.url.trim();
  }
  if (Object.hasOwn(record, "title")) {
    if (
      typeof record.title !== "string" ||
      !record.title.trim() ||
      record.title.trim().length > 120
    ) {
      return Response.json(
        { message: "Video title must be 1 to 120 characters." },
        { status: 400 },
      );
    }
    payload.title = record.title.trim();
  }
  if (Object.hasOwn(record, "kind")) {
    if (
      record.kind !== "trailer" &&
      record.kind !== "teaser" &&
      record.kind !== "clip" &&
      record.kind !== "featurette"
    ) {
      return Response.json(
        { message: "Provide a supported video kind." },
        { status: 400 },
      );
    }
    payload.kind = record.kind;
  }
  if (Object.hasOwn(record, "durationSeconds")) {
    if (
      record.durationSeconds !== null &&
      (typeof record.durationSeconds !== "number" ||
        !Number.isSafeInteger(record.durationSeconds) ||
        record.durationSeconds <= 0)
    ) {
      return Response.json(
        { message: "Video duration must be a positive whole number." },
        { status: 400 },
      );
    }
    payload.durationSeconds = record.durationSeconds;
  }
  if (Object.hasOwn(record, "position")) {
    if (
      typeof record.position !== "number" ||
      !Number.isSafeInteger(record.position) ||
      record.position < 0
    ) {
      return Response.json({ message: "Provide a valid position." }, { status: 400 });
    }
    payload.position = record.position;
  }

  const result = await updateAdminMovieVideo(
    numericMovieId,
    numericVideoId,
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
  const { movieId, videoId } = await params;
  const numericMovieId = Number(movieId);
  const numericVideoId = Number(videoId);

  if (
    !/^[1-9]\d*$/.test(movieId) ||
    !Number.isSafeInteger(numericMovieId) ||
    !/^[1-9]\d*$/.test(videoId) ||
    !Number.isSafeInteger(numericVideoId)
  ) {
    return Response.json(
      { message: "Invalid movie or video ID." },
      { status: 400 },
    );
  }

  const result = await deleteAdminMovieVideo(numericMovieId, numericVideoId);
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

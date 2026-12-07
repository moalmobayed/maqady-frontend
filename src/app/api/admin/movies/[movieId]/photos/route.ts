import { createAdminMoviePhoto } from "@/lib/admin/movies/service";
import type { AdminMoviePhotoKind } from "@/lib/admin/movies/types";

const maxPhotoSizeBytes = 10 * 1024 * 1024;
const idempotencyKeyPattern =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ movieId: string }>;
};

function isPhotoKind(value: FormDataEntryValue | null): value is AdminMoviePhotoKind {
  return value === "still" || value === "behind_the_scenes";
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { message: "Provide a valid multipart photo upload." },
      { status: 400 },
    );
  }

  const allowedFields = new Set(["kind", "caption", "file"]);
  for (const field of formData.keys()) {
    if (!allowedFields.has(field)) {
      return Response.json(
        { message: `Unsupported photo field: ${field}.` },
        { status: 400 },
      );
    }
  }

  const kinds = formData.getAll("kind");
  const captions = formData.getAll("caption");
  const files = formData.getAll("file");
  if (
    kinds.length !== 1 ||
    !isPhotoKind(kinds[0]) ||
    captions.length > 1 ||
    (captions.length === 1 && typeof captions[0] !== "string") ||
    files.length !== 1 ||
    !(files[0] instanceof File)
  ) {
    return Response.json(
      { message: "Provide one photo file and a supported photo kind." },
      { status: 400 },
    );
  }

  const file = files[0];
  if (
    file.size === 0 ||
    file.size > maxPhotoSizeBytes ||
    (file.type !== "image/jpeg" && file.type !== "image/png")
  ) {
    return Response.json(
      { message: "Photos must be JPG or PNG files up to 10 MB." },
      { status: 400 },
    );
  }

  const caption = captions[0];
  if (typeof caption === "string" && caption.length > 200) {
    return Response.json(
      { message: "Photo captions must be 200 characters or fewer." },
      { status: 400 },
    );
  }

  const result = await createAdminMoviePhoto({
    movieId: Number(movieId),
    file,
    kind: kinds[0],
    ...(typeof caption === "string" ? { caption } : {}),
    idempotencyKey,
  });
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

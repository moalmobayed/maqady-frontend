import {
  deleteAdminPersonPhoto,
  uploadAdminPersonPhoto,
} from "@/lib/admin/people/service";

const MAX_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;
const UUID_PATTERN =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

type RouteContext = {
  params: Promise<{ personId: string }>;
};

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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { message: "Provide a valid multipart photo upload." },
      { status: 400 },
    );
  }

  const files = formData.getAll("file");
  if (
    [...formData.keys()].some((field) => field !== "file") ||
    files.length !== 1 ||
    !(files[0] instanceof File)
  ) {
    return Response.json(
      { message: "Provide exactly one image file in the file field." },
      { status: 400 },
    );
  }

  const file = files[0];
  if (
    file.size === 0 ||
    file.size > MAX_PHOTO_SIZE_BYTES ||
    (file.type !== "image/jpeg" && file.type !== "image/png")
  ) {
    return Response.json(
      { message: "Photo files must be JPG or PNG and no more than 10 MB." },
      { status: 400 },
    );
  }

  const result = await uploadAdminPersonPhoto(
    Number(personId),
    file,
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

export async function DELETE(request: Request, { params }: RouteContext) {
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

  const result = await deleteAdminPersonPhoto(
    Number(personId),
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

  return new Response(null, {
    status: 204,
    headers: { "cache-control": "no-store" },
  });
}

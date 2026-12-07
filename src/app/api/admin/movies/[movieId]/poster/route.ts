import {
  deleteAdminMoviePoster,
  updateAdminMoviePoster,
} from "@/lib/admin/movies/service";

const maxPosterSizeBytes = 10 * 1024 * 1024;

type RouteContext = {
  params: Promise<{ movieId: string }>;
};

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
) {
  const { movieId } = await params;
  if (!/^[1-9]\d*$/.test(movieId) || !Number.isSafeInteger(Number(movieId))) {
    return Response.json({ message: "Invalid movie ID." }, { status: 400 });
  }

  const result = await deleteAdminMoviePoster(Number(movieId));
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

export async function PUT(request: Request, { params }: RouteContext) {
  const { movieId } = await params;
  if (!/^[1-9]\d*$/.test(movieId) || !Number.isSafeInteger(Number(movieId))) {
    return Response.json({ message: "Invalid movie ID." }, { status: 400 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { message: "Provide a valid multipart poster upload." },
      { status: 400 },
    );
  }

  const fields = [...formData.keys()];
  const files = formData.getAll("file");
  if (
    fields.length !== 1 ||
    fields[0] !== "file" ||
    files.length !== 1 ||
    !(files[0] instanceof File)
  ) {
    return Response.json(
      { message: "Provide exactly one poster image in the file field." },
      { status: 400 },
    );
  }

  const file = files[0];
  if (
    file.size === 0 ||
    file.size > maxPosterSizeBytes ||
    (file.type !== "image/jpeg" && file.type !== "image/png")
  ) {
    return Response.json(
      { message: "Posters must be JPG or PNG files up to 10 MB." },
      { status: 400 },
    );
  }

  const result = await updateAdminMoviePoster(Number(movieId), file);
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

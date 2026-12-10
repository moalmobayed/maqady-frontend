import { getAdminShowtimeCancellationPreview } from "@/lib/admin/showtimes/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ showtimeId: string }> },
) {
  const { showtimeId } = await context.params;
  const parsedShowtimeId = Number(showtimeId);
  if (
    !/^[1-9]\d*$/.test(showtimeId) ||
    !Number.isSafeInteger(parsedShowtimeId)
  ) {
    return Response.json(
      { message: "Provide a valid showtime ID." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const result = await getAdminShowtimeCancellationPreview(parsedShowtimeId);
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

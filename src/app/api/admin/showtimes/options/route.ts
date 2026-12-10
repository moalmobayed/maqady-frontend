import { getAdminShowtimeFormOptions } from "@/lib/admin/showtimes/options";

/** The New showtime form's choices: every Now showing movie and every theater. */
export async function GET() {
  const result = await getAdminShowtimeFormOptions();
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      { status: result.status, headers: { "cache-control": "no-store" } },
    );
  }
  return Response.json(result.data, { headers: { "cache-control": "no-store" } });
}

import { getAdminShowtimeHallOptions } from "@/lib/admin/showtimes/options";

/** The active halls of one theater, for the New showtime form. */
export async function GET(request: Request) {
  const values = new URL(request.url).searchParams.getAll("theaterId");
  if (values.length !== 1 || !/^[1-9]\d{0,15}$/.test(values[0]) ||
      !Number.isSafeInteger(Number(values[0]))) {
    return Response.json(
      { message: "Provide exactly one valid theaterId." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const result = await getAdminShowtimeHallOptions(Number(values[0]));
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      { status: result.status, headers: { "cache-control": "no-store" } },
    );
  }
  return Response.json({ items: result.data }, { headers: { "cache-control": "no-store" } });
}

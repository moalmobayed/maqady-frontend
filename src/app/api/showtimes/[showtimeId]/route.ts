import { callBookingApi, isShowtimeId, passThrough } from "@/lib/booking/server";

type RouteContext = { params: Promise<{ showtimeId: string }> };

/** The seat page: the showtime header, the hall's layout and the zone prices (public). */
export async function GET(_request: Request, { params }: RouteContext) {
  const { showtimeId } = await params;
  if (!isShowtimeId(showtimeId)) {
    return Response.json({ message: "Invalid showtime ID." }, { status: 400 });
  }
  const result = await callBookingApi(`showtimes/${showtimeId}`);
  return result.ok ? passThrough(result.response) : result.response;
}

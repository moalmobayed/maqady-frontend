import { getTheaterDetails, getTheaterShowtimes } from "@/lib/theaters/service";

type RouteContext = {
  params: Promise<{ theaterId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { theaterId } = await params;
  if (!/^[1-9]\d*$/.test(theaterId)) {
    return Response.json({ error: "Invalid theater ID." }, { status: 400 });
  }

  const id = Number(theaterId);
  if (!Number.isSafeInteger(id)) {
    return Response.json({ error: "Invalid theater ID." }, { status: 400 });
  }

  const details = await getTheaterDetails(id);
  if (!details.ok) {
    return Response.json(
      { error: details.error.message },
      {
        status:
          details.error.kind === "not-found"
            ? 404
            : details.error.kind === "configuration"
              ? 500
              : 502,
      },
    );
  }

  const showtimes = await getTheaterShowtimes(id);

  return Response.json({
    theater: details.data,
    showtimes: showtimes.ok ? showtimes.data : null,
    showtimesError: showtimes.ok ? null : showtimes.error.message,
  });
}

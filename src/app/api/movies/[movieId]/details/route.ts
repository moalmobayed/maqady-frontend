import {
  getCatalogErrorStatus,
  getMovieDetails,
  getMovieShowtimes,
  getSimilarMovies,
} from "@/lib/movies/service";

type RouteContext = {
  params: Promise<{ movieId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { movieId } = await params;
  if (!/^[1-9]\d*$/.test(movieId)) {
    return Response.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  const id = Number(movieId);
  if (!Number.isSafeInteger(id)) {
    return Response.json({ error: "Invalid movie ID." }, { status: 400 });
  }

  const movieResult = await getMovieDetails(id);
  if (!movieResult.ok) {
    return Response.json(
      { error: movieResult.error.message },
      {
        status:
          movieResult.error.kind === "not-found"
            ? 404
            : getCatalogErrorStatus(movieResult.error),
      },
    );
  }

  const [showtimesResult, similarMoviesResult] = await Promise.all([
    getMovieShowtimes(id),
    getSimilarMovies(id),
  ]);

  return Response.json({
    movie: movieResult.data,
    showtimes: showtimesResult.ok ? showtimesResult.data : null,
    showtimesError: showtimesResult.ok
      ? null
      : showtimesResult.error.message,
    similarMovies: similarMoviesResult.ok ? similarMoviesResult.data : [],
  });
}

import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import {
  MovieDetailsLoadError,
  MovieDetailsPage,
} from "@/components/movies/movie-details-page";
import {
  getMovieDetails,
  getMovieShowtimes,
  getSimilarMovies,
} from "@/lib/movies/service";
import { movieHref, parseIdOrSlug, slugOrId } from "@/lib/slugs";

export const metadata: Metadata = {
  title: "Movie Details | Maqady",
  description:
    "Explore movie details, cast, videos, photos, and upcoming Maqady showtimes.",
};

type MovieDetailsRouteProps = {
  params: Promise<{ movieId: string }>;
};

export default async function MovieDetailsRoute({
  params,
}: MovieDetailsRouteProps) {
  const { movieId: segment } = await params;
  const idOrSlug = parseIdOrSlug(segment);
  if (idOrSlug === null) notFound();

  const movieResult = await getMovieDetails(idOrSlug);
  if (!movieResult.ok) {
    if (movieResult.error.kind === "not-found") notFound();
    return <MovieDetailsLoadError message={movieResult.error.message} />;
  }

  // An id, an old slug or another case: send the browser to the movie's current address.
  if (slugOrId(movieResult.data) !== idOrSlug || decodeURIComponent(segment) !== idOrSlug) {
    permanentRedirect(movieHref(movieResult.data));
  }

  const movieId = movieResult.data.id;
  const [showtimesResult, similarMoviesResult] = await Promise.all([
    getMovieShowtimes(movieId),
    getSimilarMovies(movieId),
  ]);

  return (
    <MovieDetailsPage
      key={movieId}
      initialData={{
        movie: movieResult.data,
        showtimes: showtimesResult.ok ? showtimesResult.data : null,
        similarMovies: similarMoviesResult.ok
          ? similarMoviesResult.data
          : [],
        showtimesError: showtimesResult.ok
          ? null
          : showtimesResult.error.message,
      }}
    />
  );
}

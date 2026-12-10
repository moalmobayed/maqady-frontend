"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { Movie } from "@/lib/home/types";
import { http } from "@/lib/http/client";
import {
  isMovieDetailsResponse,
  isMovieShowtimesDetailResponse,
  isMovieSimilarResponse,
  type MovieDetails,
  type MovieShowtimes,
} from "./types";
import {
  isMovieCatalogPage,
  type MovieCatalogPage,
  type MovieShowDate,
} from "./types";

export type MovieCatalogFilters = {
  status: Movie["status"];
  query: string;
  genres: string[];
  showDate: MovieShowDate;
  castId: number | null;
};

export const movieKeys = {
  all: ["movies"] as const,
  lists: () => [...movieKeys.all, "list"] as const,
  list: (filters: MovieCatalogFilters) =>
    [...movieKeys.lists(), filters] as const,
  genres: () => [...movieKeys.all, "genres"] as const,
  people: () => [...movieKeys.all, "people"] as const,
  details: (id: number) => [...movieKeys.all, "detail", id] as const,
};

export type MovieDetailsQueryData = {
  movie: MovieDetails;
  showtimes: MovieShowtimes | null;
  showtimesError: string | null;
  similarMovies: Movie[];
};

function responseError(payload: unknown, fallback: string): string {
  return typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
    ? payload.error
    : fallback;
}

async function fetchMovieDetails(
  movieId: number,
): Promise<MovieDetailsQueryData> {
  const response = await http.get<unknown>(`/api/movies/${movieId}/details`, {
    validateStatus: () => true,
  });
  const payload = response.data;

  if (response.status < 200 || response.status >= 300) {
    throw new Error(
      responseError(payload, "We couldn't load this movie. Please try again."),
    );
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("movie" in payload) ||
    !("showtimes" in payload) ||
    !("showtimesError" in payload) ||
    !("similarMovies" in payload) ||
    !isMovieDetailsResponse(payload.movie) ||
    (payload.showtimes !== null &&
      !isMovieShowtimesDetailResponse(payload.showtimes)) ||
    (payload.showtimesError !== null &&
      typeof payload.showtimesError !== "string") ||
    !Array.isArray(payload.similarMovies) ||
    !isMovieSimilarResponse({ items: payload.similarMovies }) ||
    payload.movie.id !== movieId ||
    (payload.showtimes !== null && payload.showtimes.movieId !== movieId)
  ) {
    throw new Error("The movie service returned invalid detail data.");
  }

  return {
    movie: payload.movie,
    showtimes: payload.showtimes,
    showtimesError: payload.showtimesError,
    similarMovies: payload.similarMovies,
  };
}

export function useMovieDetails(
  movieId: number,
  initialData?: MovieDetailsQueryData,
) {
  return useQuery({
    queryKey: movieKeys.details(movieId),
    queryFn: () => fetchMovieDetails(movieId),
    initialData,
    staleTime: 30_000,
  });
}

async function fetchMovieCatalogPage(
  filters: MovieCatalogFilters,
  cursor: string | null,
): Promise<MovieCatalogPage> {
  const params = new URLSearchParams({
    status: filters.status,
  });
  if (filters.query) params.set("q", filters.query);
  for (const genre of filters.genres) params.append("genres", genre);
  if (filters.showDate !== "any") params.set("showDate", filters.showDate);
  if (filters.castId !== null) params.set("cast", String(filters.castId));
  if (cursor) params.set("cursor", cursor);

  const response = await http.get<unknown>("/api/movies", {
    params,
    validateStatus: () => true,
  });
  const payload = response.data;

  if (response.status < 200 || response.status >= 300) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "We couldn't load more movies. Please try again.";
    throw new Error(message);
  }
  if (!isMovieCatalogPage(payload)) {
    throw new Error("The movie service returned an invalid page.");
  }
  return payload;
}

export function useMovieCatalogInfinite(
  filters: MovieCatalogFilters,
  initialCatalog: MovieCatalogPage | null,
) {
  return useInfiniteQuery({
    queryKey: movieKeys.list(filters),
    queryFn: ({ pageParam }) =>
      fetchMovieCatalogPage(filters, pageParam as string | null),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(initialCatalog),
    initialData: initialCatalog
      ? { pages: [initialCatalog], pageParams: [null] }
      : undefined,
    staleTime: 30_000,
  });
}

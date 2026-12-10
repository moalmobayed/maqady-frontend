import "server-only";
import {
  isMovieCreditsResponse,
  isMovieCatalogPage,
  isMovieDetailsResponse,
  isMovieGenresResponse,
  isMoviePeopleResponse,
  isMovieSimilarResponse,
  isMovieShowtimesDetailResponse,
  isMovieShowtimesResponse,
  type MovieCatalogPage,
  type MovieCatalogError,
  type MovieCatalogQuery,
  type MovieCatalogResult,
  type MovieDetailsResult,
  type MovieGenresResult,
  type MoviePeopleResult,
  type MoviePerson,
  type MovieSimilarResult,
  type MovieShowDate,
  type MovieShowtimesResult,
} from "./types";
import type { Movie } from "@/lib/home/types";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";

const REQUEST_TIMEOUT_MS = 60_000;
const DEFAULT_CATALOG_PAGE_SIZE = 6;
const FILTERED_CATALOG_PAGE_SIZE = 50;
const FILTER_CURSOR_PREFIX = "filtered:";

type JsonResult =
  | { ok: true; data: unknown }
  | { ok: false; error: MovieCatalogError & { status?: number } };

type MovieFilterOptions = {
  showDate: MovieShowDate;
  castId: number | null;
};

function failure(
  kind: MovieCatalogError["kind"],
  message: string,
): MovieCatalogResult {
  return { ok: false, error: { kind, message } };
}

const CONFIGURATION_ERROR: MovieCatalogError = {
  kind: "configuration",
  message: "The movie service URL is invalid. Check MAQADY_API_BASE_URL.",
};

type ApiParams = URLSearchParams | Record<string, string>;

/** GETs a public API path; an unreachable API comes back as a MovieCatalogError. */
async function requestApi(
  path: string,
  params: ApiParams | undefined,
  onNetworkError: (error: unknown) => MovieCatalogError,
): Promise<BackendResponse | MovieCatalogError> {
  try {
    return await backendRequest(path, { params, timeoutMs: REQUEST_TIMEOUT_MS });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return CONFIGURATION_ERROR;
    }
    return onNetworkError(error);
  }
}

function isApiError(value: BackendResponse | MovieCatalogError): value is MovieCatalogError {
  return "kind" in value;
}

async function requestJson(
  path: string,
  label: string,
  params?: ApiParams,
): Promise<JsonResult> {
  const response = await requestApi(path, params, (error) => {
    console.error(`${label} request failed:`, error);
    return {
      kind: "network",
      message: `We couldn't reach the ${label.toLowerCase()} service. Please try again shortly.`,
    };
  });
  if (isApiError(response)) return { ok: false, error: response };

  if (!response.ok) {
    console.error(`${label} API returned an unsuccessful response:`, {
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return {
      ok: false,
      error: {
        kind: "http",
        message: `We couldn't load ${label.toLowerCase()}. Please try again.`,
        status: response.status,
      },
    };
  }

  if (typeof response.data === "string") {
    console.error(`${label} API returned invalid JSON.`);
    return {
      ok: false,
      error: {
        kind: "invalid-response",
        message: `The ${label.toLowerCase()} service returned unreadable data.`,
      },
    };
  }
  return { ok: true, data: response.data };
}

function buildCatalogParams(
  query: MovieCatalogQuery,
  cursor: string | null | undefined,
): URLSearchParams {
  const params = new URLSearchParams();
  params.set("status", query.status);
  params.set("limit", String(query.pageSize ?? DEFAULT_CATALOG_PAGE_SIZE));

  if (query.query) params.set("q", query.query);
  for (const genre of query.genres) {
    params.append("genres", genre);
  }
  if (cursor) params.set("cursor", cursor);

  return params;
}

async function requestCatalog(
  query: MovieCatalogQuery,
  cursor: string | null | undefined = query.cursor,
): Promise<MovieCatalogResult> {
  const response = await requestApi(
    "movies",
    buildCatalogParams(query, cursor),
    (error) => {
      console.error("Movie catalog request failed:", error);
      return {
        kind: "network",
        message: "We couldn't reach the movie service. Please try again shortly.",
      };
    },
  );
  if (isApiError(response)) return failure(response.kind, response.message);

  if (!response.ok) {
    console.error("Movie catalog API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return failure(
      "http",
      "We couldn't load the movie catalog. Please try again.",
    );
  }

  const payload = response.data;
  if (typeof payload === "string") {
    console.error("Movie catalog API returned invalid JSON.");
    return failure(
      "invalid-response",
      "The movie service returned an unreadable response. Please try again.",
    );
  }

  if (!isMovieCatalogPage(payload)) {
    console.error("Movie catalog response did not match the expected contract.");
    return failure(
      "invalid-response",
      "The movie service returned incomplete information. Please try again.",
    );
  }

  return { ok: true, data: payload };
}

export async function getMovieCatalog(
  query: MovieCatalogQuery,
): Promise<MovieCatalogResult> {
  return requestCatalog(query);
}

export async function getMovieGenres(): Promise<MovieGenresResult> {
  const response = await requestApi("genres", undefined, (error) => {
    console.error("Movie genres request failed:", error);
    return {
      kind: "network",
      message: "We couldn't load movie filters. Please try again shortly.",
    };
  });
  if (isApiError(response)) return { ok: false, error: response };

  if (!response.ok) {
    console.error("Movie genres API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return {
      ok: false,
      error: {
        kind: "http",
        message: "We couldn't load movie filters. Please try again.",
      },
    };
  }

  const payload = response.data;
  if (typeof payload === "string") {
    console.error("Movie genres API returned invalid JSON.");
    return {
      ok: false,
      error: {
        kind: "invalid-response",
        message: "The movie service returned unreadable filter data.",
      },
    };
  }

  if (!isMovieGenresResponse(payload)) {
    console.error("Movie genres response did not match the expected contract.");
    return {
      ok: false,
      error: {
        kind: "invalid-response",
        message: "The movie service returned incomplete filter data.",
      },
    };
  }

  return { ok: true, data: payload.items };
}

export async function getMoviePeople(): Promise<MoviePeopleResult> {
  const people: MoviePerson[] = [];
  const personIds = new Set<number>();
  const cursors = new Set<string>();
  let cursor: string | null = null;

  do {
    const params: Record<string, string> = { limit: "100" };
    if (cursor) params.cursor = cursor;

    const result = await requestJson("people", "Movie cast", params);
    if (!result.ok) return result;
    if (!isMoviePeopleResponse(result.data)) {
      console.error("Movie cast response did not match the expected contract.");
      return {
        ok: false,
        error: {
          kind: "invalid-response",
          message: "The movie service returned incomplete cast data.",
        },
      };
    }

    for (const person of result.data.items) {
      if (
        person.roles.includes("actor") &&
        !personIds.has(person.id)
      ) {
        personIds.add(person.id);
        people.push(person);
      }
    }

    cursor = result.data.nextCursor;
    if (cursor && cursors.has(cursor)) {
      console.error("Movie cast pagination returned a repeated cursor.");
      return {
        ok: false,
        error: {
          kind: "invalid-response",
          message: "The movie service returned an invalid cast page sequence.",
        },
      };
    }
    if (cursor) cursors.add(cursor);
  } while (cursor);

  return { ok: true, data: people };
}

/** A public movie by id or by slug (current or old; the response carries the current one). */
export async function getMovieDetails(
  movieId: number | string,
): Promise<MovieDetailsResult> {
  const result = await requestJson(
    `movies/${encodeURIComponent(String(movieId))}`,
    "Movie details",
  );
  if (!result.ok) {
    if (result.error.status === 404) {
      return {
        ok: false,
        error: {
          kind: "not-found",
          message: "This movie is no longer available.",
        },
      };
    }
    return result;
  }

  if (
    !isMovieDetailsResponse(result.data) ||
    (typeof movieId === "number" && result.data.id !== movieId)
  ) {
    console.error(`Movie ${movieId} response did not match the expected detail contract.`);
    return {
      ok: false,
      error: {
        kind: "invalid-response",
        message: "The movie service returned incomplete movie details.",
      },
    };
  }

  return { ok: true, data: result.data };
}

export async function getSimilarMovies(
  movieId: number,
): Promise<MovieSimilarResult> {
  const result = await requestJson(
    `movies/${movieId}/similar`,
    "Similar movies",
  );
  if (!result.ok) return result;

  if (!isMovieSimilarResponse(result.data)) {
    console.error(`Movie ${movieId} similar response did not match the expected contract.`);
    return {
      ok: false,
      error: {
        kind: "invalid-response",
        message: "The movie service returned incomplete similar-movie information.",
      },
    };
  }

  return { ok: true, data: result.data.items.filter((movie) => movie.id !== movieId) };
}

export async function getMovieShowtimes(
  movieId: number,
): Promise<MovieShowtimesResult> {
  const result = await requestJson(
    `movies/${movieId}/showtimes`,
    "Movie showtimes",
  );
  if (!result.ok) return result;

  if (
    !isMovieShowtimesDetailResponse(result.data) ||
    result.data.movieId !== movieId
  ) {
    console.error(`Movie ${movieId} showtimes did not match the expected contract.`);
    return {
      ok: false,
      error: {
        kind: "invalid-response",
        message: "The movie service returned incomplete showtime information.",
      },
    };
  }

  return { ok: true, data: result.data };
}

async function getAllMovies(
  query: Omit<MovieCatalogQuery, "cursor">,
): Promise<
  | {
      ok: true;
      items: Movie[];
      tabCounts: MovieCatalogPage["tabCounts"];
    }
  | { ok: false; error: MovieCatalogError }
> {
  const items: Movie[] = [];
  const movieIds = new Set<number>();
  const cursors = new Set<string>();
  let cursor: string | null = null;
  let tabCounts: { nowShowing: number; comingSoon: number } | null = null;

  do {
    const result = await requestCatalog(
      { ...query, pageSize: FILTERED_CATALOG_PAGE_SIZE },
      cursor,
    );
    if (!result.ok) return result;

    tabCounts ??= result.data.tabCounts;
    for (const movie of result.data.items) {
      if (movieIds.has(movie.id)) continue;
      movieIds.add(movie.id);
      items.push(movie);
    }

    cursor = result.data.nextCursor;
    if (cursor && cursors.has(cursor)) {
      console.error("Movie catalog pagination returned a repeated cursor.");
      return {
        ok: false,
        error: {
          kind: "invalid-response",
          message: "The movie service returned an invalid page sequence.",
        },
      };
    }
    if (cursor) cursors.add(cursor);
  } while (cursor);

  return {
    ok: true,
    items,
    tabCounts: tabCounts ?? { nowShowing: 0, comingSoon: 0 },
  };
}

function dateAfter(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function matchesShowDate(
  days: { cinemaDate: string; showtimeCount: number }[],
  cinemaDate: string,
  showDate: MovieShowDate,
): boolean {
  if (showDate === "any") return true;

  if (showDate === "today" || showDate === "tomorrow") {
    const targetDate =
      showDate === "today" ? cinemaDate : dateAfter(cinemaDate, 1);
    return days.some(
      (day) => day.cinemaDate === targetDate && day.showtimeCount > 0,
    );
  }

  return days.some((day) => {
    if (day.cinemaDate < cinemaDate || day.showtimeCount === 0) return false;
    const weekday = new Date(`${day.cinemaDate}T00:00:00.000Z`).getUTCDay();
    return weekday === 5 || weekday === 6;
  });
}

async function matchesMovieFilters(
  movie: Movie,
  filters: MovieFilterOptions,
): Promise<{ ok: true; matches: boolean } | { ok: false; error: MovieCatalogError }> {
  let matches = true;

  if (filters.castId !== null) {
    const result = await requestJson(`movies/${movie.id}`, "Movie cast credits");
    if (!result.ok) return result;
    if (!isMovieCreditsResponse(result.data)) {
      console.error(`Movie ${movie.id} credits did not match the expected contract.`);
      return {
        ok: false,
        error: {
          kind: "invalid-response",
          message: "The movie service returned incomplete movie cast data.",
        },
      };
    }
    matches =
      matches &&
      result.data.credits.some(
        (credit) =>
          credit.role === "actor" && credit.person.id === filters.castId,
      );
  }

  if (matches && filters.showDate !== "any") {
    const result = await requestJson(
      `movies/${movie.id}/showtimes`,
      "Movie showtimes",
    );
    if (!result.ok) return result;
    if (!isMovieShowtimesResponse(result.data)) {
      console.error(`Movie ${movie.id} showtimes did not match the expected contract.`);
      return {
        ok: false,
        error: {
          kind: "invalid-response",
          message: "The movie service returned incomplete showtime data.",
        },
      };
    }
    matches =
      matches &&
      matchesShowDate(
        result.data.days,
        result.data.cinemaDate,
        filters.showDate,
      );
  }

  return { ok: true, matches };
}

export async function getMovieCatalogWithFilters(
  query: Omit<MovieCatalogQuery, "cursor">,
  filters: MovieFilterOptions,
  cursor: string | null = null,
): Promise<MovieCatalogResult> {
  if (filters.showDate === "any" && filters.castId === null) {
    return requestCatalog(query, cursor);
  }

  let offset = 0;
  if (cursor) {
    const match = new RegExp(`^${FILTER_CURSOR_PREFIX}(\\d+)$`).exec(cursor);
    if (!match) {
      return failure("invalid-response", "The movie page cursor is invalid.");
    }
    offset = Number(match[1]);
    if (!Number.isSafeInteger(offset)) {
      return failure("invalid-response", "The movie page cursor is invalid.");
    }
  }

  const catalogResult = await getAllMovies(query);
  if (!catalogResult.ok) {
    return failure(catalogResult.error.kind, catalogResult.error.message);
  }

  const matchingMovies: Movie[] = [];
  const concurrency = 5;
  for (let start = 0; start < catalogResult.items.length; start += concurrency) {
    const batch = catalogResult.items.slice(start, start + concurrency);
    const results = await Promise.all(
      batch.map((movie) => matchesMovieFilters(movie, filters)),
    );
    const failed = results.find((result) => !result.ok);
    if (failed && !failed.ok) {
      return failure(failed.error.kind, failed.error.message);
    }
    results.forEach((result, index) => {
      if (result.ok && result.matches) matchingMovies.push(batch[index]);
    });
  }

  const pageSize = query.pageSize ?? DEFAULT_CATALOG_PAGE_SIZE;
  const items = matchingMovies.slice(offset, offset + pageSize);
  const nextOffset = offset + items.length;

  return {
    ok: true,
    data: {
      items,
      total: matchingMovies.length,
      nextCursor:
        nextOffset < matchingMovies.length
          ? `${FILTER_CURSOR_PREFIX}${nextOffset}`
          : null,
      tabCounts: catalogResult.tabCounts,
    },
  };
}

export function getCatalogErrorStatus(error: MovieCatalogError): number {
  return error.kind === "http" ? 502 : 500;
}

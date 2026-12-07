import type {
  AdminMovieCreatePayload,
  AdminMovieStatus,
  AdminMovieUpdatePayload,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && Boolean(value.trim());
}

function isNullableText(value: unknown, maxLength: number): value is string | null {
  return (
    value === null ||
    (typeof value === "string" && value.trim().length <= maxLength)
  );
}

function normalizeNullableText(value: string | null): string | null {
  if (value === null) return null;
  return value.trim() || null;
}

function isMovieStatus(value: unknown): value is AdminMovieStatus {
  return (
    value === "draft" ||
    value === "coming_soon" ||
    value === "now_showing" ||
    value === "archived"
  );
}

export function parseAdminMoviePayload(
  value: unknown,
): AdminMovieCreatePayload | null {
  if (!isRecord(value)) return null;

  if (
    !isNonEmptyString(value.title) ||
    !isNonEmptyString(value.synopsis) ||
    !isNonEmptyString(value.releaseDate) ||
    !isNonEmptyString(value.ageRating) ||
    !isNonEmptyString(value.language) ||
    !isNonEmptyString(value.country) ||
    !isNonEmptyString(value.productionCompany) ||
    !isNonEmptyString(value.budgetLabel) ||
    !isNonEmptyString(value.filmingLocations) ||
    !isNonEmptyString(value.ratingSource)
  ) {
    return null;
  }

  if (
    typeof value.runtimeMinutes !== "number" ||
    !Number.isSafeInteger(value.runtimeMinutes) ||
    value.runtimeMinutes <= 0 ||
    typeof value.rating !== "number" ||
    !Number.isFinite(value.rating) ||
    value.rating < 0 ||
    value.rating > 10 ||
    typeof value.releaseDate !== "string" ||
    !isDateOnly(value.releaseDate) ||
    typeof value.synopsis !== "string" ||
    value.synopsis.length > 600 ||
    !Array.isArray(value.genreIds) ||
    value.genreIds.length === 0 ||
    !value.genreIds.every(
      (genreId) =>
        typeof genreId === "number" &&
        Number.isSafeInteger(genreId) &&
        genreId > 0,
    )
  ) {
    return null;
  }

  return {
    title: value.title.trim(),
    synopsis: value.synopsis.trim(),
    runtimeMinutes: value.runtimeMinutes,
    releaseDate: value.releaseDate,
    ageRating: value.ageRating.trim(),
    language: value.language.trim(),
    country: value.country.trim(),
    productionCompany: value.productionCompany.trim(),
    budgetLabel: value.budgetLabel.trim(),
    filmingLocations: value.filmingLocations.trim(),
    rating: value.rating,
    ratingSource: value.ratingSource.trim(),
    genreIds: value.genreIds,
  };
}

export function parseAdminMovieUpdatePayload(
  value: unknown,
): AdminMovieUpdatePayload | null {
  if (!isRecord(value)) return null;

  const allowedFields = new Set([
    "title",
    "synopsis",
    "runtimeMinutes",
    "releaseDate",
    "ageRating",
    "language",
    "country",
    "productionCompany",
    "budgetLabel",
    "filmingLocations",
    "rating",
    "ratingSource",
    "genreIds",
    "status",
    "featuredPosition",
    "heroVideoId",
    "backdropPhotoId",
  ]);
  const keys = Object.keys(value);
  if (
    keys.length === 0 ||
    keys.some((key) => !allowedFields.has(key))
  ) {
    return null;
  }

  const payload: AdminMovieUpdatePayload = {};

  if (Object.hasOwn(value, "title")) {
    if (
      !isNonEmptyString(value.title) ||
      value.title.trim().length > 200
    ) {
      return null;
    }
    payload.title = value.title.trim();
  }

  if (Object.hasOwn(value, "synopsis")) {
    if (!isNullableText(value.synopsis, 600)) return null;
    payload.synopsis = normalizeNullableText(value.synopsis);
  }

  if (Object.hasOwn(value, "runtimeMinutes")) {
    if (
      value.runtimeMinutes !== null &&
      (typeof value.runtimeMinutes !== "number" ||
        !Number.isSafeInteger(value.runtimeMinutes) ||
        value.runtimeMinutes < 1 ||
        value.runtimeMinutes > 600)
    ) {
      return null;
    }
    payload.runtimeMinutes = value.runtimeMinutes;
  }

  if (Object.hasOwn(value, "releaseDate")) {
    if (
      value.releaseDate !== null &&
      (typeof value.releaseDate !== "string" ||
        !isDateOnly(value.releaseDate))
    ) {
      return null;
    }
    payload.releaseDate = value.releaseDate;
  }

  if (Object.hasOwn(value, "ageRating")) {
    if (
      value.ageRating !== "G" &&
      value.ageRating !== "PG" &&
      value.ageRating !== "12+" &&
      value.ageRating !== "16+" &&
      value.ageRating !== "18+"
    ) {
      return null;
    }
    payload.ageRating = value.ageRating;
  }

  const nullableTextFields = [
    ["language", 80],
    ["country", 80],
    ["productionCompany", 120],
    ["budgetLabel", 40],
    ["filmingLocations", 200],
    ["ratingSource", 80],
  ] as const;
  for (const [field, maxLength] of nullableTextFields) {
    if (Object.hasOwn(value, field)) {
      if (!isNullableText(value[field], maxLength)) return null;
      payload[field] = normalizeNullableText(value[field]);
    }
  }

  if (Object.hasOwn(value, "rating")) {
    if (
      value.rating !== null &&
      (typeof value.rating !== "number" ||
        !Number.isFinite(value.rating) ||
        value.rating < 0 ||
        value.rating > 10 ||
        !Number.isInteger(value.rating * 10))
    ) {
      return null;
    }
    payload.rating = value.rating;
  }

  if (Object.hasOwn(value, "genreIds")) {
    if (
      !Array.isArray(value.genreIds) ||
      value.genreIds.length > 5 ||
      !value.genreIds.every(
        (genreId) =>
          typeof genreId === "number" &&
          Number.isSafeInteger(genreId) &&
          genreId > 0,
      ) ||
      new Set(value.genreIds).size !== value.genreIds.length
    ) {
      return null;
    }
    payload.genreIds = value.genreIds;
  }

  if (Object.hasOwn(value, "status")) {
    if (!isMovieStatus(value.status)) return null;
    payload.status = value.status;
  }

  if (Object.hasOwn(value, "featuredPosition")) {
    if (
      value.featuredPosition !== null &&
      (typeof value.featuredPosition !== "number" ||
        !Number.isSafeInteger(value.featuredPosition) ||
        value.featuredPosition < 1 ||
        value.featuredPosition > 5)
    ) {
      return null;
    }
    payload.featuredPosition = value.featuredPosition;
  }

  for (const field of ["heroVideoId", "backdropPhotoId"] as const) {
    if (Object.hasOwn(value, field)) {
      if (
        value[field] !== null &&
        (typeof value[field] !== "number" ||
          !Number.isSafeInteger(value[field]) ||
          value[field] < 1)
      ) {
        return null;
      }
      payload[field] = value[field];
    }
  }

  return payload;
}

import { isMoviePeopleResponse, type MoviePerson } from "@/lib/movies/types";

export type AdminPerson = MoviePerson & {
  slug: string;
  birthYear: number | null;
  birthPlace: string | null;
  creditCount: number;
  knownFor: { id: number; title: string }[];
};

export type AdminPeoplePage = {
  items: AdminPerson[];
  nextCursor: string | null;
  total: number;
};

export type AdminPeopleRoleCounts = {
  all: number;
  actor: number;
  director: number;
  writer: number;
  crew: number;
};

export type AdminPeopleResult =
  | { ok: true; data: AdminPeoplePage }
  | { ok: false; status: number; message: string };

export type AdminPersonResult =
  | { ok: true; data: AdminPersonDetail }
  | { ok: false; status: number; message: string; code?: string };

export type AdminPersonCredit = {
  id: number;
  role: string;
  characterName: string | null;
  movie: { id: number; title: string };
};

export type AdminPersonDetail = MoviePerson & {
  slug: string;
  birthDate: string | null;
  birthPlace: string | null;
  nationality: string | null;
  bio: string | null;
  instagramUrl: string | null;
  imdbUrl: string | null;
  websiteUrl: string | null;
  creditedRoles: string[];
  credits: AdminPersonCredit[];
};

export type AdminPersonCreatePayload = {
  fullName: string;
  birthDate: string | null;
  birthPlace: string | null;
  nationality: string | null;
  bio: string | null;
  instagramUrl: string | null;
  imdbUrl: string | null;
  websiteUrl: string | null;
  roles: string[];
};

export type AdminPersonUpdatePayload = AdminPersonCreatePayload;

export type AdminPersonCreated = {
  id: number;
  slug: string;
  fullName: string;
};

export type AdminPersonCreateResult =
  | { ok: true; person: AdminPersonCreated }
  | { ok: false; status: number; message: string };

export type AdminPersonDeleteResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export type AdminPersonPhotoDeleteResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export type AdminPeopleRoleCountsResult =
  | { ok: true; data: AdminPeopleRoleCounts }
  | { ok: false; status: number; message: string };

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

function isNullableText(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isAdminPersonCredit(value: unknown): value is AdminPersonCredit {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.role === "string" &&
    (value.characterName === null ||
      typeof value.characterName === "string") &&
    isRecord(value.movie) &&
    typeof value.movie.id === "number" &&
    Number.isSafeInteger(value.movie.id) &&
    value.movie.id > 0 &&
    typeof value.movie.title === "string"
  );
}

function isAdminPerson(value: unknown): value is AdminPerson {
  if (
    !isRecord(value) ||
    !isMoviePeopleResponse({ items: [value], nextCursor: null }) ||
    typeof value.slug !== "string" ||
    !value.slug ||
    (value.birthYear !== null &&
      (typeof value.birthYear !== "number" ||
        !Number.isSafeInteger(value.birthYear) ||
        value.birthYear < 0)) ||
    (value.birthPlace !== null && typeof value.birthPlace !== "string") ||
    typeof value.creditCount !== "number" ||
    !Number.isSafeInteger(value.creditCount) ||
    value.creditCount < 0 ||
    !Array.isArray(value.knownFor)
  ) {
    return false;
  }

  return value.knownFor.every(
    (movie) =>
      isRecord(movie) &&
      typeof movie.id === "number" &&
      Number.isSafeInteger(movie.id) &&
      movie.id > 0 &&
      typeof movie.title === "string",
  );
}

export function isAdminPersonDetail(
  value: unknown,
): value is AdminPersonDetail {
  return (
    isRecord(value) &&
    isMoviePeopleResponse({ items: [value], nextCursor: null }) &&
    typeof value.slug === "string" &&
    value.slug.length > 0 &&
    (value.birthDate === null ||
      (typeof value.birthDate === "string" &&
        isDateOnly(value.birthDate))) &&
    isNullableText(value.birthPlace) &&
    isNullableText(value.nationality) &&
    isNullableText(value.bio) &&
    isNullableText(value.instagramUrl) &&
    isNullableText(value.imdbUrl) &&
    isNullableText(value.websiteUrl) &&
    Array.isArray(value.creditedRoles) &&
    value.creditedRoles.every((role) => typeof role === "string") &&
    Array.isArray(value.credits) &&
    value.credits.every(isAdminPersonCredit)
  );
}

export function isAdminPeoplePage(value: unknown): value is AdminPeoplePage {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    value.items.every(isAdminPerson) &&
    (value.nextCursor === null ||
      (typeof value.nextCursor === "string" &&
        Boolean(value.nextCursor.trim()))) &&
    typeof value.total === "number" &&
    Number.isSafeInteger(value.total) &&
    value.total >= 0
  );
}

export function isAdminPeopleRoleCounts(
  value: unknown,
): value is AdminPeopleRoleCounts {
  return (
    isRecord(value) &&
    ["all", "actor", "director", "writer", "crew"].every(
      (key) =>
        typeof value[key] === "number" &&
        Number.isSafeInteger(value[key]) &&
        value[key] >= 0,
    )
  );
}

export function isAdminPersonCreated(
  value: unknown,
): value is AdminPersonCreated {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.slug === "string" &&
    value.slug.length > 0 &&
    typeof value.fullName === "string" &&
    value.fullName.length > 0
  );
}

/** The contract's `CreditRole` values, in role-list order. */
export const ADMIN_CREDIT_ROLES = [
  "actor",
  "voice",
  "director",
  "writer",
  "producer",
  "cinematographer",
  "composer",
] as const;

export type AdminCreditRole = (typeof ADMIN_CREDIT_ROLES)[number];

/** Roles that may carry a character name (`PersonCreditRequest.characterName`). */
export const ADMIN_CHARACTER_ROLES: readonly string[] = ["actor", "voice"];

export const ADMIN_CREDIT_CHARACTER_MAX_LENGTH = 120;
export const ADMIN_PERSON_CREDITS_MAX = 200;

/** One item of `ReplacePersonCreditsRequest.credits`. */
export type AdminPersonCreditInput = {
  movieId: number;
  role: AdminCreditRole;
  characterName: string | null;
};

export type AdminPersonCreditsPayload = {
  credits: AdminPersonCreditInput[];
};

/** A movie offered when adding a credit (from `GET /admin/movies?q=`). */
export type AdminCreditMovieOption = {
  id: number;
  title: string;
  releaseDate: string | null;
  status: string;
};

export type AdminCreditMovieOptionsResult =
  | { ok: true; data: AdminCreditMovieOption[] }
  | { ok: false; status: number; message: string };

export function isAdminCreditRole(value: unknown): value is AdminCreditRole {
  return (
    typeof value === "string" &&
    (ADMIN_CREDIT_ROLES as readonly string[]).includes(value)
  );
}

export function isAdminCreditMovieOption(
  value: unknown,
): value is AdminCreditMovieOption {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.title === "string" &&
    (value.releaseDate === null || typeof value.releaseDate === "string") &&
    typeof value.status === "string"
  );
}

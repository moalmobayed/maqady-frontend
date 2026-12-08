import type {
  AdminPersonCreatePayload,
  AdminPersonUpdatePayload,
} from "./types";

const roles = new Set([
  "actor",
  "voice",
  "director",
  "writer",
  "producer",
  "cinematographer",
  "composer",
]);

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

function nullableText(
  value: unknown,
  maxLength: number,
): value is string | null {
  return (
    value === null ||
    (typeof value === "string" && value.trim().length <= maxLength)
  );
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.hostname.includes(".") &&
      !/(?:^|\.)https?$/.test(url.hostname.toLowerCase()) &&
      !url.pathname.includes("://")
    );
  } catch {
    return false;
  }
}

function nullableUrl(value: unknown): value is string | null {
  if (value === null) return true;
  if (typeof value !== "string" || value.trim().length > 2048) return false;
  return isValidHttpUrl(value);
}

function normalizedText(value: string | null): string | null {
  return value?.trim() || null;
}

export function parseAdminPersonCreatePayload(
  value: unknown,
): AdminPersonCreatePayload | null {
  if (!isRecord(value)) return null;

  const allowedFields = new Set([
    "fullName",
    "birthDate",
    "birthPlace",
    "nationality",
    "bio",
    "instagramUrl",
    "imdbUrl",
    "websiteUrl",
    "roles",
  ]);
  if (Object.keys(value).some((key) => !allowedFields.has(key))) return null;

  if (
    typeof value.fullName !== "string" ||
    !value.fullName.trim() ||
    value.fullName.trim().length > 120 ||
    (value.birthDate !== null &&
      (typeof value.birthDate !== "string" || !isDateOnly(value.birthDate))) ||
    !nullableText(value.birthPlace, 120) ||
    !nullableText(value.nationality, 80) ||
    !nullableText(value.bio, 400) ||
    !nullableUrl(value.instagramUrl) ||
    !nullableUrl(value.imdbUrl) ||
    !nullableUrl(value.websiteUrl) ||
    !Array.isArray(value.roles) ||
    value.roles.length === 0 ||
    !value.roles.every(
      (role) => typeof role === "string" && roles.has(role),
    )
  ) {
    return null;
  }

  return {
    fullName: value.fullName.trim(),
    birthDate: value.birthDate,
    birthPlace: normalizedText(value.birthPlace),
    nationality: normalizedText(value.nationality),
    bio: normalizedText(value.bio),
    instagramUrl: normalizedText(value.instagramUrl),
    imdbUrl: normalizedText(value.imdbUrl),
    websiteUrl: normalizedText(value.websiteUrl),
    roles: [...new Set(value.roles)],
  };
}

export function parseAdminPersonUpdatePayload(
  value: unknown,
): AdminPersonUpdatePayload | null {
  return parseAdminPersonCreatePayload(value);
}

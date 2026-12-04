/**
 * Public page addresses. The API answers each movie, theater and person with its current
 * `slug`; an API from before slugs answers none, so the id stands in (the API takes both).
 */

type Addressable = { id: number; slug?: string };

/** A path segment of a movie or theater page: a slug or an id, as the API accepts it. */
const ID_OR_SLUG = /^(?:[1-9]\d{0,15}|[\p{Ll}\p{Lo}\p{Lm}\p{N}]+(?:-[\p{Ll}\p{Lo}\p{Lm}\p{N}]+)*)$/u;

export function slugOrId(item: Addressable): string {
  return item.slug && item.slug.length > 0 ? item.slug : String(item.id);
}

export function movieHref(movie: Addressable): string {
  return `/movies/${encodeURIComponent(slugOrId(movie))}`;
}

export function theaterHref(theater: Addressable): string {
  return `/theaters/${encodeURIComponent(slugOrId(theater))}`;
}

/**
 * The page segment as the API expects it: URL-decoded, lowercased, or null when it can be
 * neither an id nor a slug (the page is then not found without asking the API).
 */
export function parseIdOrSlug(segment: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    return null;
  }
  const value = decoded.toLowerCase();
  return value.length <= 120 && ID_OR_SLUG.test(value) ? value : null;
}

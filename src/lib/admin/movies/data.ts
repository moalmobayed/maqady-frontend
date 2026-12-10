import type { ImageAsset } from "@/lib/home/types";
import type {
  AdminMovieCredit,
  AdminMovieCreditRole,
  AdminMovieEditorState,
  AdminMovieGenre,
  AdminMovieListItem,
  AdminMoviePhoto,
  AdminMovieArtworkTone,
  AdminMovieVideo,
  AdminMovieStatus,
  AdminMovieStatusCounts,
  AdminMoviesPage,
} from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`Invalid movies response: ${path}.`);
  return value;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string") {
    throw new Error(`Invalid movies response: ${path}.`);
  }
  return value;
}

function nonEmptyText(value: unknown, path: string): string {
  const result = text(value, path);
  if (!result.trim()) throw new Error(`Invalid movies response: ${path}.`);
  return result;
}

function optionalText(value: unknown, path: string): string {
  if (value === null || value === undefined) return "";
  return text(value, path);
}

export function normalizeAdminMovieSlug(value: string) {
  try {
    return decodeURIComponent(value).normalize("NFC");
  } catch {
    return value.normalize("NFC");
  }
}

function count(value: unknown, path: string): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new Error(`Invalid movies response: ${path}.`);
  }
  return value;
}

function dateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isNonNegativeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isImageAsset(value: unknown): value is ImageAsset | null {
  return (
    value === null ||
    (isRecord(value) &&
      (typeof value.alt === "string" || value.alt === null) &&
      Array.isArray(value.variants) &&
      value.variants.every(
        (variant) =>
          isRecord(variant) &&
          typeof variant.name === "string" &&
          typeof variant.url === "string" &&
          isHttpUrl(variant.url) &&
          isNonNegativeInteger(variant.width) &&
          variant.width > 0 &&
          isNonNegativeInteger(variant.height) &&
          variant.height > 0,
      ))
  );
}

function isHttpUrl(value: string) {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function movieStatus(value: unknown, path: string): AdminMovieStatus {
  if (
    value !== "draft" &&
    value !== "coming_soon" &&
    value !== "now_showing" &&
    value !== "archived"
  ) {
    throw new Error(`Invalid movies response: ${path}.`);
  }
  return value;
}

function genre(value: unknown, path: string): AdminMovieGenre {
  const item = record(value, path);
  const id = item.id;
  if (
    typeof id !== "number" ||
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    throw new Error(`Invalid movies response: ${path}.id.`);
  }

  return {
    id,
    name: text(item.name, `${path}.name`),
    slug: text(item.slug, `${path}.slug`),
  };
}

const photoArtworkTones: AdminMovieArtworkTone[] = [
  "ocean",
  "teal",
  "violet",
  "rose",
  "amber",
];

function adminMoviePhoto(value: unknown, index: number): AdminMoviePhoto {
  const path = `movie.photos[${index}]`;
  const photo = record(value, path);
  const id = count(photo.id, `${path}.id`);
  if (id === 0) throw new Error(`Invalid movies response: ${path}.id.`);

  const kind = text(photo.kind, `${path}.kind`);
  if (kind !== "still" && kind !== "behind_the_scenes") {
    throw new Error(`Invalid movies response: ${path}.kind.`);
  }
  if (photo.caption !== null && typeof photo.caption !== "string") {
    throw new Error(`Invalid movies response: ${path}.caption.`);
  }
  if (typeof photo.isBackdrop !== "boolean") {
    throw new Error(`Invalid movies response: ${path}.isBackdrop.`);
  }
  const image = imageAsset(photo.image, `${path}.image`);
  if (!image) throw new Error(`Invalid movies response: ${path}.image.`);

  const caption = photo.caption;
  return {
    id: String(id),
    title:
      typeof caption === "string" && caption.trim()
        ? caption
        : `Photo ${id}`,
    kind,
    caption,
    position: count(photo.position, `${path}.position`),
    artworkTone: photoArtworkTones[index % photoArtworkTones.length],
    isBackdrop: photo.isBackdrop,
    image,
  };
}

function formatVideoDuration(durationSeconds: number) {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function adminMovieVideo(value: unknown, index: number): AdminMovieVideo {
  const path = `movie.videos[${index}]`;
  const video = record(value, path);
  const id = count(video.id, `${path}.id`);
  const durationSeconds = count(
    video.durationSeconds,
    `${path}.durationSeconds`,
  );
  if (id === 0 || durationSeconds === 0) {
    throw new Error(`Invalid movies response: ${path}.`);
  }
  if (typeof video.isHero !== "boolean") {
    throw new Error(`Invalid movies response: ${path}.isHero.`);
  }

  const youtubeUrl = text(video.watchUrl, `${path}.watchUrl`);
  const embedUrl = text(video.embedUrl, `${path}.embedUrl`);
  const thumbnailUrl = text(video.thumbnailUrl, `${path}.thumbnailUrl`);
  if (
    !isHttpUrl(youtubeUrl) ||
    !isHttpUrl(embedUrl) ||
    !isHttpUrl(thumbnailUrl)
  ) {
    throw new Error(`Invalid movies response: ${path} URLs.`);
  }

  return {
    id: String(id),
    title: nonEmptyText(video.title, `${path}.title`),
    kind: nonEmptyText(video.kind, `${path}.kind`),
    duration: formatVideoDuration(durationSeconds),
    durationSeconds,
    youtubeUrl,
    youtubeId: nonEmptyText(video.youtubeId, `${path}.youtubeId`),
    embedUrl,
    thumbnailUrl,
    position: count(video.position, `${path}.position`),
    isHero: video.isHero,
  };
}

function adminMovieCredit(value: unknown, index: number): AdminMovieCredit {
  const path = `movie.credits[${index}]`;
  const credit = record(value, path);
  const id = count(credit.id, `${path}.id`);
  if (id === 0) throw new Error(`Invalid movies response: ${path}.id.`);

  const person = record(credit.person, `${path}.person`);
  const personId = count(person.id, `${path}.person.id`);
  if (personId === 0) {
    throw new Error(`Invalid movies response: ${path}.person.id.`);
  }

  const role = text(credit.role, `${path}.role`).toLowerCase();
  const roleMap: Partial<Record<string, AdminMovieCreditRole>> = {
    actor: "Actor",
    director: "Director",
    writer: "Writer",
    cinematographer: "Cinematographer",
    composer: "Composer",
  };

  return {
    id: String(id),
    person: nonEmptyText(person.fullName, `${path}.person.fullName`),
    characterName:
      credit.characterName === null || credit.characterName === undefined
        ? ""
        : text(credit.characterName, `${path}.characterName`),
    roles: roleMap[role] ? [roleMap[role]] : [],
  };
}

function imageAsset(value: unknown, path: string): ImageAsset | null {
  if (value === null || value === undefined) return null;

  const item = record(value, path);
  if (item.alt !== null && typeof item.alt !== "string") {
    throw new Error(`Invalid movies response: ${path}.alt.`);
  }
  if (!Array.isArray(item.variants)) {
    throw new Error(`Invalid movies response: ${path}.variants.`);
  }

  return {
    alt: item.alt,
    variants: item.variants.map((variantValue, index) => {
      const variantPath = `${path}.variants[${index}]`;
      const variant = record(variantValue, variantPath);
      const width = count(variant.width, `${variantPath}.width`);
      const height = count(variant.height, `${variantPath}.height`);
      if (width === 0 || height === 0) {
        throw new Error(`Invalid movies response: ${variantPath} dimensions.`);
      }

      const url = text(variant.url, `${variantPath}.url`);
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch {
        throw new Error(`Invalid movies response: ${variantPath}.url.`);
      }
      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        throw new Error(`Invalid movies response: ${variantPath}.url.`);
      }

      return {
        name: text(variant.name, `${variantPath}.name`),
        url,
        width,
        height,
      };
    }),
  };
}

function movieItem(value: unknown, index: number): AdminMovieListItem {
  const path = `items[${index}]`;
  const item = record(value, path);
  const id = item.id;
  if (
    typeof id !== "number" ||
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    throw new Error(`Invalid movies response: ${path}.id.`);
  }

  const releaseDate = text(item.releaseDate, `${path}.releaseDate`);
  if (!dateOnly(releaseDate)) {
    throw new Error(`Invalid movies response: ${path}.releaseDate.`);
  }

  const updatedAt = text(item.updatedAt, `${path}.updatedAt`);
  if (
    !/(?:Z|[+-]\d{2}:\d{2})$/i.test(updatedAt) ||
    !Number.isFinite(Date.parse(updatedAt))
  ) {
    throw new Error(`Invalid movies response: ${path}.updatedAt.`);
  }
  const runtimeMinutes = count(item.runtimeMinutes, `${path}.runtimeMinutes`);
  if (runtimeMinutes === 0) {
    throw new Error(`Invalid movies response: ${path}.runtimeMinutes.`);
  }
  if (!Array.isArray(item.genres)) {
    throw new Error(`Invalid movies response: ${path}.genres.`);
  }

  const featuredPosition =
    item.featuredPosition === null
      ? null
      : count(item.featuredPosition, `${path}.featuredPosition`);

  return {
    id: String(id),
    publicSlug: nonEmptyText(item.slug, `${path}.slug`),
    title: nonEmptyText(item.title, `${path}.title`),
    status: movieStatus(item.status, `${path}.status`),
    ageRating: nonEmptyText(item.ageRating, `${path}.ageRating`),
    runtimeMinutes,
    releaseDate,
    genres: item.genres.map((value, genreIndex) =>
      genre(value, `${path}.genres[${genreIndex}]`),
    ),
    poster: imageAsset(item.poster, `${path}.poster`),
    featuredPosition,
    photoCount: count(item.photoCount, `${path}.photoCount`),
    videoCount: count(item.videoCount, `${path}.videoCount`),
    creditCount: count(item.creditCount, `${path}.creditCount`),
    updatedAt,
    showtimeCount: isNonNegativeInteger(item.showtimeCount) ? item.showtimeCount : null,
    revenue30d: revenueAmount(item.revenue30d),
  };
}

/** Piastres of the list's 30-day takings, or null when the backend doesn't send them. */
function revenueAmount(value: unknown): number | null {
  if (typeof value !== "object" || value === null) return null;
  const amount = (value as { amount?: unknown }).amount;
  return isNonNegativeInteger(amount) ? amount : null;
}

export function mapAdminMoviesPage(value: unknown): AdminMoviesPage {
  const response = record(value, "root");
  if (!Array.isArray(response.items)) {
    throw new Error("Invalid movies response: items.");
  }
  if (
    response.nextCursor !== null &&
    (typeof response.nextCursor !== "string" || !response.nextCursor.trim())
  ) {
    throw new Error("Invalid movies response: nextCursor.");
  }

  const statusCountsValue = record(response.statusCounts, "statusCounts");
  const statusCounts: AdminMovieStatusCounts = {
    draft: count(statusCountsValue.draft, "statusCounts.draft"),
    comingSoon: count(statusCountsValue.comingSoon, "statusCounts.comingSoon"),
    nowShowing: count(statusCountsValue.nowShowing, "statusCounts.nowShowing"),
    archived: count(statusCountsValue.archived, "statusCounts.archived"),
  };

  return {
    items: response.items.map(movieItem),
    nextCursor: response.nextCursor,
    total: count(response.total, "total"),
    statusCounts,
    ...(typeof response.page === "number"
      ? {
          page: count(response.page, "page"),
          pageSize: count(response.pageSize, "pageSize"),
          totalPages: count(response.totalPages, "totalPages"),
        }
      : {}),
  };
}

export function mapAdminMovieDetails(
  value: unknown,
  expectedId: number,
  expectedSlug?: string,
): AdminMovieEditorState {
  const movie = record(value, "movie");
  if (count(movie.id, "movie.id") !== expectedId) {
    throw new Error("Invalid movie response: movie.id.");
  }
  const publicSlug = nonEmptyText(movie.slug, "movie.slug");
  if (
    expectedSlug &&
    normalizeAdminMovieSlug(publicSlug) !==
      normalizeAdminMovieSlug(expectedSlug)
  ) {
    throw new Error("Invalid movie response: movie.slug.");
  }

  const releaseDate =
    movie.releaseDate === null || movie.releaseDate === undefined
      ? ""
      : text(movie.releaseDate, "movie.releaseDate");
  if (releaseDate && !dateOnly(releaseDate)) {
    throw new Error("Invalid movie response: movie.releaseDate.");
  }

  const updatedAt = text(movie.updatedAt, "movie.updatedAt");
  if (
    !/(?:Z|[+-]\d{2}:\d{2})$/i.test(updatedAt) ||
    !Number.isFinite(Date.parse(updatedAt))
  ) {
    throw new Error("Invalid movie response: movie.updatedAt.");
  }

  if (
    !Array.isArray(movie.genres) ||
    !Array.isArray(movie.photos) ||
    !Array.isArray(movie.videos) ||
    !Array.isArray(movie.credits) ||
    !Array.isArray(movie.publishBlockers)
  ) {
    throw new Error("Invalid movie response: detail collections.");
  }

  let runtimeMinutes = "";
  if (movie.runtimeMinutes !== null && movie.runtimeMinutes !== undefined) {
    const parsedRuntime = count(movie.runtimeMinutes, "movie.runtimeMinutes");
    if (parsedRuntime === 0) {
      throw new Error("Invalid movie response: movie.runtimeMinutes.");
    }
    runtimeMinutes = String(parsedRuntime);
  }

  const heroVideoId =
    movie.heroVideoId === null
      ? ""
      : String(count(movie.heroVideoId, "movie.heroVideoId"));
  if (heroVideoId === "0") {
    throw new Error("Invalid movie response: movie.heroVideoId.");
  }
  const featuredPosition =
    movie.featuredPosition === null
      ? null
      : count(movie.featuredPosition, "movie.featuredPosition");
  if (
    movie.backdropPhotoId !== null &&
    count(movie.backdropPhotoId, "movie.backdropPhotoId") === 0
  ) {
    throw new Error("Invalid movie response: movie.backdropPhotoId.");
  }
  const photos = movie.photos
    .map(adminMoviePhoto)
    .sort((first, second) => first.position - second.position);
  const videos = movie.videos
    .map(adminMovieVideo)
    .sort(
      (first, second) =>
        (first.position ?? 0) - (second.position ?? 0),
    );
  const credits = movie.credits.map(adminMovieCredit);
  let rating = "";
  if (movie.rating !== null && movie.rating !== undefined) {
    if (typeof movie.rating !== "number" || !Number.isFinite(movie.rating)) {
      throw new Error("Invalid movie response: movie.rating.");
    }
    rating = String(movie.rating);
  }

  return {
    id: expectedId,
    publicSlug,
    title: nonEmptyText(movie.title, "movie.title"),
    status: movieStatus(movie.status, "movie.status"),
    runtimeMinutes,
    releaseDate,
    ageRating: optionalText(movie.ageRating, "movie.ageRating"),
    language: optionalText(movie.language, "movie.language"),
    country: optionalText(movie.country, "movie.country"),
    productionCompany: optionalText(
      movie.productionCompany,
      "movie.productionCompany",
    ),
    budgetLabel: optionalText(movie.budgetLabel, "movie.budgetLabel"),
    filmingLocations: optionalText(
      movie.filmingLocations,
      "movie.filmingLocations",
    ),
    rating,
    ratingSource: optionalText(movie.ratingSource, "movie.ratingSource"),
    synopsis: optionalText(movie.synopsis, "movie.synopsis"),
    genres: movie.genres.map((value, index) =>
      genre(value, `movie.genres[${index}]`).name,
    ),
    artworkTone: "ocean",
    poster: imageAsset(movie.poster, "movie.poster"),
    photoCount: photos.length,
    videoCount: videos.length,
    creditCount: movie.credits.length,
    showtimeCount: null,
    dataAvailability: "catalog-only",
    posterFileName: null,
    backdropFileName: null,
    videos,
    photos,
    credits,
    showtimes: [],
    publishing: {
      featureInHomeCarousel: featuredPosition !== null,
      featuredPosition,
      heroVideoId,
      ticketsOnSaleFrom: "",
      hideAfter: "",
    },
    lastEditedAt: new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      hour12: true,
      minute: "2-digit",
    }).format(new Date(updatedAt)),
  };
}

export function isAdminMoviesPage(value: unknown): value is AdminMoviesPage {
  if (!isRecord(value) || !Array.isArray(value.items)) return false;
  if (
    value.nextCursor !== null &&
    (typeof value.nextCursor !== "string" || !value.nextCursor.trim())
  ) {
    return false;
  }
  if (
    typeof value.total !== "number" ||
    !Number.isSafeInteger(value.total) ||
    value.total < 0
  ) {
    return false;
  }

  const statusCounts = value.statusCounts;
  if (!isRecord(statusCounts)) return false;
  if (
    !["draft", "comingSoon", "nowShowing", "archived"].every((key) => {
      const item = statusCounts[key];
      return (
        typeof item === "number" &&
        Number.isSafeInteger(item) &&
        item >= 0
      );
    })
  ) {
    return false;
  }

  return value.items.every((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      !/^[1-9]\d*$/.test(item.id) ||
      !Number.isSafeInteger(Number(item.id))
    ) {
      return false;
    }
    return (
      (item.status === "draft" ||
        item.status === "coming_soon" ||
        item.status === "now_showing" ||
        item.status === "archived") &&
      typeof item.publicSlug === "string" &&
      Boolean(item.publicSlug.trim()) &&
      typeof item.title === "string" &&
      Boolean(item.title.trim()) &&
      Array.isArray(item.genres) &&
      item.genres.every(
        (itemGenre) =>
          isRecord(itemGenre) &&
          isNonNegativeInteger(itemGenre.id) &&
          itemGenre.id > 0 &&
          typeof itemGenre.name === "string" &&
          typeof itemGenre.slug === "string",
      ) &&
      typeof item.releaseDate === "string" &&
      dateOnly(item.releaseDate) &&
      typeof item.ageRating === "string" &&
      Boolean(item.ageRating.trim()) &&
      isNonNegativeInteger(item.runtimeMinutes) &&
      item.runtimeMinutes > 0 &&
      isNonNegativeInteger(item.photoCount) &&
      isNonNegativeInteger(item.videoCount) &&
      isNonNegativeInteger(item.creditCount) &&
      (item.showtimeCount === null ||
        isNonNegativeInteger(item.showtimeCount)) &&
      (item.revenue30d === null || isNonNegativeInteger(item.revenue30d)) &&
      isImageAsset(item.poster) &&
      (item.featuredPosition === null ||
        isNonNegativeInteger(item.featuredPosition)) &&
      typeof item.updatedAt === "string" &&
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(item.updatedAt) &&
      Number.isFinite(Date.parse(item.updatedAt))
    );
  });
}

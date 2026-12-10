import type { ImageAsset } from "@/lib/home/types";

export type AdminMovieStatus =
  | "now_showing"
  | "coming_soon"
  | "draft"
  | "archived";

export type AdminMovieCreatePayload = {
  title: string;
  synopsis: string;
  runtimeMinutes: number;
  releaseDate: string;
  ageRating: string;
  language: string;
  country: string;
  productionCompany: string;
  budgetLabel: string;
  filmingLocations: string;
  rating: number;
  ratingSource: string;
  genreIds: number[];
};

export type AdminMovieUpdatePayload = {
  title?: string;
  synopsis?: string | null;
  runtimeMinutes?: number | null;
  releaseDate?: string | null;
  ageRating?: string;
  language?: string | null;
  country?: string | null;
  productionCompany?: string | null;
  budgetLabel?: string | null;
  filmingLocations?: string | null;
  rating?: number | null;
  ratingSource?: string | null;
  genreIds?: number[];
  status?: AdminMovieStatus;
  featuredPosition?: number | null;
  heroVideoId?: number | null;
  backdropPhotoId?: number | null;
};

export type AdminMovieCreateResult = {
  id: number;
  slug: string;
  title: string;
  status: AdminMovieStatus;
};

export type AdminMovieStatusFilter = "all" | AdminMovieStatus;

export type AdminMovieGenre = {
  id: number;
  name: string;
  slug: string;
};

export type AdminMovieStatusCounts = {
  draft: number;
  comingSoon: number;
  nowShowing: number;
  archived: number;
};

export type AdminMovieArtworkTone =
  | "ocean"
  | "rose"
  | "amber"
  | "teal"
  | "violet";

export type AdminMoviePhotoKind = "still" | "behind_the_scenes";

export type AdminMoviePhotoUpdatePayload = {
  kind?: AdminMoviePhotoKind;
  caption?: string | null;
  position?: number;
  isBackdrop?: boolean;
};

export type AdminMovieListItem = {
  id: string;
  publicSlug: string;
  title: string;
  genres: AdminMovieGenre[];
  releaseDate: string;
  status: AdminMovieStatus;
  showtimeCount: number | null;
  videoCount: number;
  photoCount: number;
  creditCount: number;
  revenue30d: number | null;
  runtimeMinutes: number;
  ageRating: string;
  poster: ImageAsset | null;
  featuredPosition: number | null;
  updatedAt: string;
};

export type AdminMoviesPage = {
  items: AdminMovieListItem[];
  nextCursor: string | null;
  total: number;
  statusCounts: AdminMovieStatusCounts;
  /** Set in page mode (`page`/`pageSize` asked for). */
  page?: number;
  pageSize?: number;
  totalPages?: number;
};

export type AdminMovieArchiveResult = {
  archivedIds: number[];
  alreadyArchivedIds: number[];
};

export type AdminMovieEditorTab =
  | "details"
  | "media"
  | "cast-crew"
  | "showtimes"
  | "publishing";

export type AdminMovieVideo = {
  id: string;
  title: string;
  kind: string;
  duration: string;
  durationSeconds?: number;
  youtubeUrl: string;
  youtubeId?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
  position?: number;
  fileName?: string;
  isHero: boolean;
};

export type AdminMovieVideoKind =
  | "trailer"
  | "teaser"
  | "clip"
  | "featurette";

export type AdminMovieVideoCreatePayload = {
  url: string;
  title: string;
  kind: AdminMovieVideoKind;
  durationSeconds: number;
};

export type AdminMovieVideoUpdatePayload = {
  url?: string;
  title?: string;
  kind?: AdminMovieVideoKind;
  durationSeconds?: number | null;
  position?: number;
};

export type AdminMoviePhoto = {
  id: string;
  title: string;
  kind: AdminMoviePhotoKind;
  caption: string | null;
  position: number;
  artworkTone: AdminMovieArtworkTone;
  isBackdrop: boolean;
  image: ImageAsset;
};

export type AdminMovieCreditRole =
  | "Actor"
  | "Director"
  | "Writer"
  | "Cinematographer"
  | "Composer";

export type AdminMovieCredit = {
  id: string;
  person: string;
  characterName: string;
  roles: AdminMovieCreditRole[];
};

export type AdminMovieShowtime = {
  id: string;
  date: string;
  time: string;
  theater: string;
  hall: string;
  format: string;
  soldPercent: number;
};

export type AdminMovieEditorState = {
  id: number | null;
  publicSlug: string;
  title: string;
  status: AdminMovieStatus;
  runtimeMinutes: string;
  releaseDate: string;
  ageRating: string;
  language: string;
  country: string;
  productionCompany: string;
  budgetLabel: string;
  filmingLocations: string;
  rating: string;
  ratingSource: string;
  synopsis: string;
  genres: string[];
  artworkTone: AdminMovieArtworkTone;
  poster: ImageAsset | null;
  photoCount: number;
  videoCount: number;
  creditCount: number;
  showtimeCount: number | null;
  dataAvailability: "catalog-only" | "local-draft";
  posterFileName: string | null;
  backdropFileName: string | null;
  videos: AdminMovieVideo[];
  photos: AdminMoviePhoto[];
  credits: AdminMovieCredit[];
  showtimes: AdminMovieShowtime[];
  publishing: {
    featureInHomeCarousel: boolean;
    /** The home carousel slot (1–5) the movie holds or will take; null when not featured. */
    featuredPosition: number | null;
    heroVideoId: string;
    ticketsOnSaleFrom: string;
    hideAfter: string;
  };
  lastEditedAt: string;
};

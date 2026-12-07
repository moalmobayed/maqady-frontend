import type {
  AdminMovieCreditRole,
  AdminMovieEditorTab,
  AdminMovieListItem,
  AdminMovieStatus,
  AdminMovieStatusFilter,
} from "./types";

export const adminMovieGenreOptions = [
  "Action",
  "Adventure",
  "Animation",
  "Comedy",
  "Crime",
  "Drama",
  "Family",
  "History",
  "Horror",
  "Mystery",
  "Romance",
  "Sci-fi",
  "Thriller",
  "War",
];

export const adminMovieGenreIds: Readonly<Record<string, number>> = {
  Action: 1,
  Adventure: 2,
  Animation: 3,
  Comedy: 4,
  Drama: 5,
  Family: 6,
  Mystery: 7,
  Romance: 8,
  "Sci-fi": 9,
  Thriller: 10,
};

export const adminMovieCreditRoleOptions: AdminMovieCreditRole[] = [
  "Actor",
  "Director",
  "Writer",
  "Cinematographer",
  "Composer",
];

export type AdminMovieFilters = {
  status: AdminMovieStatusFilter;
  query: string;
};

export const adminMovieStatusOptions: {
  value: AdminMovieStatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "now_showing", label: "Now showing" },
  { value: "coming_soon", label: "Coming soon" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
];

export const adminMovieStatusTransitions: Readonly<
  Record<AdminMovieStatus, readonly AdminMovieStatus[]>
> = {
  draft: ["draft", "coming_soon", "now_showing", "archived"],
  coming_soon: ["coming_soon", "draft", "now_showing", "archived"],
  now_showing: ["now_showing", "archived"],
  archived: ["archived", "coming_soon", "now_showing"],
};

export function canTransitionAdminMovieStatus(
  from: AdminMovieStatus,
  to: AdminMovieStatus,
) {
  return adminMovieStatusTransitions[from].includes(to);
}

export function filterAdminMovies(
  movies: AdminMovieListItem[],
  filters: AdminMovieFilters,
): AdminMovieListItem[] {
  const query = filters.query.trim().toLocaleLowerCase();

  return movies.filter((movie) => {
    const matchesStatus =
      filters.status === "all" || movie.status === filters.status;
    const searchable = [
      movie.title,
      movie.publicSlug,
      ...movie.genres.map((genre) => genre.name),
    ]
      .join(" ")
      .toLocaleLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  });
}

export function getAdminMovieStatusCounts(
  movies: AdminMovieListItem[],
): Record<AdminMovieStatusFilter, number> {
  return {
    all: movies.length,
    now_showing: movies.filter((movie) => movie.status === "now_showing")
      .length,
    coming_soon: movies.filter((movie) => movie.status === "coming_soon")
      .length,
    draft: movies.filter((movie) => movie.status === "draft").length,
    archived: movies.filter((movie) => movie.status === "archived").length,
  };
}

export function moveAdminMovieItem<T>(
  items: T[],
  index: number,
  offset: -1 | 1,
): T[] {
  const nextIndex = index + offset;
  if (index < 0 || nextIndex < 0 || nextIndex >= items.length) return items;

  const nextItems = [...items];
  [nextItems[index], nextItems[nextIndex]] = [
    nextItems[nextIndex],
    nextItems[index],
  ];
  return nextItems;
}

export function isAdminMovieEditorTab(
  value: string | null,
): value is AdminMovieEditorTab {
  return (
    value === "details" ||
    value === "media" ||
    value === "cast-crew" ||
    value === "showtimes" ||
    value === "publishing"
  );
}

export function isAdminMovieStatus(
  value: string | null | undefined,
): value is AdminMovieStatus {
  return (
    value === "now_showing" ||
    value === "coming_soon" ||
    value === "draft" ||
    value === "archived"
  );
}

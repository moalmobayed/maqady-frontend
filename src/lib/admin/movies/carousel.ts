import type { FeaturedMovie } from "@/lib/home/types";
import type { AdminMovieStatus } from "./types";

/** The home carousel has five slots (the backend's FEATURED_POSITION_MIN..MAX). */
export const CAROUSEL_POSITIONS = [1, 2, 3, 4, 5] as const;

export type CarouselSlot = {
  position: number;
  /** Another movie in this slot now; null when free or held by this movie. */
  holder: { id: number; title: string } | null;
};

/** Who holds each carousel slot, as the home page shows it, from this movie's point of view. */
export function carouselSlots(
  featured: readonly FeaturedMovie[],
  movieId: number | null,
): CarouselSlot[] {
  return CAROUSEL_POSITIONS.map((position) => {
    const item = featured.find((entry) => entry.position === position);
    const holder =
      item && item.movie.id !== movieId
        ? { id: item.movie.id, title: item.movie.title }
        : null;
    return { position, holder };
  });
}

/** The first slot no other movie holds, or null when the carousel is full. */
export function firstFreeCarouselPosition(slots: readonly CarouselSlot[]): number | null {
  return slots.find((slot) => slot.holder === null)?.position ?? null;
}

/** Only Coming soon and Now showing movies can be in the carousel. */
export function canFeatureStatus(status: AdminMovieStatus): boolean {
  return status === "coming_soon" || status === "now_showing";
}

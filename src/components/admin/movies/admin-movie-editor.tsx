"use client";

import { ArrowLeft, ExternalLink, Eye } from "@/components/ui/icons";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { carouselSlots } from "@/lib/admin/movies/carousel";
import { homeKeys, useHomeData } from "@/lib/home/queries";
import { useQueryClient } from "@tanstack/react-query";
import type { ImageAsset } from "@/lib/home/types";
import {
  adminMovieGenreIds,
  isAdminMovieEditorTab,
} from "@/lib/admin/movies/queries";
import {
  replaceAdminMoviePhotos,
  replaceAdminMovieVideos,
} from "@/lib/admin/movies/editor-state";
import {
  useCreateAdminMovie,
  useUpdateAdminMovie,
} from "@/lib/admin/movies/client-queries";
import type {
  AdminMovieCreatePayload,
  AdminMovieEditorState,
  AdminMovieEditorTab,
  AdminMoviePhoto,
  AdminMovieUpdatePayload,
  AdminMovieVideo,
} from "@/lib/admin/movies/types";
import {
  AdminMovieArtwork,
  AdminMoviePrototypeNotice,
  AdminMovieStatusBadge,
} from "./admin-movie-shared";
import { AdminUnsavedBar } from "../admin-unsaved-bar";
import { AdminMovieTabs } from "./admin-movie-tabs";
import { AdminMovieCastCrewTab } from "./tabs/admin-movie-cast-crew-tab";
import { AdminMovieDetailsTab } from "./tabs/admin-movie-details-tab";
import { AdminMovieMediaTab } from "./tabs/admin-movie-media-tab";
import { AdminMoviePublishingTab } from "./tabs/admin-movie-publishing-tab";
import { AdminMovieShowtimesTab } from "./tabs/admin-movie-showtimes-tab";

type CreatePayloadResult =
  | { ok: true; payload: AdminMovieCreatePayload }
  | { ok: false; message: string };

type UpdatePayloadResult =
  | { ok: true; payload: AdminMovieUpdatePayload }
  | { ok: false; message: string };

function buildMovieDetailsPayload(
  movie: AdminMovieEditorState,
): CreatePayloadResult {
  const requiredFields: [string, string][] = [
    [movie.title, "Title"],
    [movie.synopsis, "Synopsis"],
    [movie.releaseDate, "Release date"],
    [movie.ageRating, "Age rating"],
    [movie.language, "Language"],
    [movie.country, "Country"],
    [movie.productionCompany, "Production company"],
    [movie.budgetLabel, "Budget label"],
    [movie.filmingLocations, "Filming locations"],
    [movie.ratingSource, "Rating source"],
  ];
  const missingField = requiredFields.find(([value]) => !value.trim());
  if (missingField) {
    return { ok: false, message: `${missingField[1]} is required.` };
  }

  const runtimeMinutes = Number(movie.runtimeMinutes);
  if (!Number.isSafeInteger(runtimeMinutes) || runtimeMinutes <= 0) {
    return { ok: false, message: "Enter a valid runtime in minutes." };
  }

  const rating = Number(movie.rating);
  if (!Number.isFinite(rating) || rating < 0 || rating > 10) {
    return { ok: false, message: "Enter a rating between 0 and 10." };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(movie.releaseDate)) {
    return { ok: false, message: "Enter a valid release date." };
  }
  const date = new Date(`${movie.releaseDate}T00:00:00.000Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== movie.releaseDate
  ) {
    return { ok: false, message: "Enter a valid release date." };
  }

  if (movie.genres.length === 0) {
    return { ok: false, message: "Select at least one genre." };
  }
  const genreIds: number[] = [];
  for (const genre of movie.genres) {
    const id = adminMovieGenreIds[genre];
    if (id === undefined) {
      return {
        ok: false,
        message: "One or more selected genres cannot be submitted yet.",
      };
    }
    genreIds.push(id);
  }

  return {
    ok: true,
    payload: {
      title: movie.title.trim(),
      synopsis: movie.synopsis.trim(),
      runtimeMinutes,
      releaseDate: movie.releaseDate,
      ageRating: movie.ageRating.trim(),
      language: movie.language.trim(),
      country: movie.country.trim(),
      productionCompany: movie.productionCompany.trim(),
      budgetLabel: movie.budgetLabel.trim(),
      filmingLocations: movie.filmingLocations.trim(),
      rating,
      ratingSource: movie.ratingSource.trim(),
      genreIds,
    },
  };
}

function buildMovieUpdatePayload(
  movie: AdminMovieEditorState,
  savedMovie: AdminMovieEditorState,
): UpdatePayloadResult {
  const payload: AdminMovieUpdatePayload = {};

  if (movie.status !== savedMovie.status) payload.status = movie.status;

  if (movie.title !== savedMovie.title) {
    const title = movie.title.trim();
    if (!title) return { ok: false, message: "Title is required." };
    if (title.length > 200) {
      return { ok: false, message: "Title must be 200 characters or fewer." };
    }
    payload.title = title;
  }

  if (movie.synopsis !== savedMovie.synopsis) {
    payload.synopsis = movie.synopsis.trim() || null;
  }

  if (movie.runtimeMinutes !== savedMovie.runtimeMinutes) {
    const runtimeMinutes = movie.runtimeMinutes.trim()
      ? Number(movie.runtimeMinutes)
      : null;
    if (
      runtimeMinutes !== null &&
      (!Number.isSafeInteger(runtimeMinutes) ||
        runtimeMinutes < 1 ||
        runtimeMinutes > 600)
    ) {
      return {
        ok: false,
        message: "Enter a runtime between 1 and 600 minutes.",
      };
    }
    payload.runtimeMinutes = runtimeMinutes;
  }

  if (movie.releaseDate !== savedMovie.releaseDate) {
    if (!movie.releaseDate) {
      payload.releaseDate = null;
    } else {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(movie.releaseDate)) {
        return { ok: false, message: "Enter a valid release date." };
      }
      const date = new Date(`${movie.releaseDate}T00:00:00.000Z`);
      if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== movie.releaseDate
      ) {
        return { ok: false, message: "Enter a valid release date." };
      }
      payload.releaseDate = movie.releaseDate;
    }
  }

  if (movie.ageRating !== savedMovie.ageRating) {
    if (
      movie.ageRating !== "G" &&
      movie.ageRating !== "PG" &&
      movie.ageRating !== "12+" &&
      movie.ageRating !== "16+" &&
      movie.ageRating !== "18+"
    ) {
      return { ok: false, message: "Select a valid age rating." };
    }
    payload.ageRating = movie.ageRating;
  }

  const nullableTextFields = [
    ["language", movie.language, savedMovie.language],
    ["country", movie.country, savedMovie.country],
    ["productionCompany", movie.productionCompany, savedMovie.productionCompany],
    ["budgetLabel", movie.budgetLabel, savedMovie.budgetLabel],
    ["filmingLocations", movie.filmingLocations, savedMovie.filmingLocations],
  ] as const;
  for (const [field, value, savedValue] of nullableTextFields) {
    if (value !== savedValue) {
      payload[field] = value.trim() || null;
    }
  }

  const ratingChanged = movie.rating !== savedMovie.rating;
  if (ratingChanged) {
    if (!movie.rating.trim()) {
      payload.rating = null;
    } else {
      const rating = Number(movie.rating);
      if (
        !Number.isFinite(rating) ||
        rating < 0 ||
        rating > 10 ||
        !Number.isInteger(rating * 10)
      ) {
        return {
          ok: false,
          message: "Enter a rating from 0 to 10 with at most one decimal place.",
        };
      }
      payload.rating = rating;
    }
  }

  if (!sameGenres(movie.genres, savedMovie.genres)) {
    if (movie.genres.length > 5) {
      return { ok: false, message: "Select no more than five genres." };
    }
    const genreIds: number[] = [];
    for (const genre of movie.genres) {
      const id = adminMovieGenreIds[genre];
      if (id === undefined) {
        return {
          ok: false,
          message: "One or more selected genres cannot be submitted yet.",
        };
      }
      genreIds.push(id);
    }
    if (new Set(genreIds).size !== genreIds.length) {
      return { ok: false, message: "A genre cannot be selected more than once." };
    }
    payload.genreIds = genreIds;
  }

  const ratingSourceChanged =
    movie.ratingSource !== savedMovie.ratingSource;
  const ratingIsNull =
    payload.rating === null ||
    (payload.rating === undefined && !movie.rating.trim());
  if (ratingChanged && ratingIsNull) {
    payload.ratingSource = null;
  } else if (ratingSourceChanged) {
    const ratingSource = movie.ratingSource.trim() || null;
    if (ratingIsNull && ratingSource) {
      return {
        ok: false,
        message: "A rating source can only be saved when a rating is set.",
      };
    }
    payload.ratingSource = ratingIsNull ? null : ratingSource;
  }

  const publishing = movie.publishing;
  const savedPublishing = savedMovie.publishing;
  if (publishing.heroVideoId !== savedPublishing.heroVideoId) {
    const heroVideoId = publishing.heroVideoId ? Number(publishing.heroVideoId) : null;
    if (heroVideoId !== null && !Number.isSafeInteger(heroVideoId)) {
      return { ok: false, message: "Choose the hero trailer again." };
    }
    payload.heroVideoId = heroVideoId;
  }

  const position = publishing.featureInHomeCarousel ? publishing.featuredPosition : null;
  const savedPosition = savedPublishing.featureInHomeCarousel
    ? savedPublishing.featuredPosition
    : null;
  if (publishing.featureInHomeCarousel && position === null) {
    return { ok: false, message: "Choose a home carousel slot for this movie." };
  }
  if (position !== savedPosition) payload.featuredPosition = position;

  return { ok: true, payload };
}

function mergePersistedMovieDetails(
  current: AdminMovieEditorState,
  updated: AdminMovieEditorState,
): AdminMovieEditorState {
  return {
    ...current,
    id: updated.id,
    publicSlug: updated.publicSlug,
    status: updated.status,
    title: updated.title,
    synopsis: updated.synopsis,
    runtimeMinutes: updated.runtimeMinutes,
    releaseDate: updated.releaseDate,
    ageRating: updated.ageRating,
    language: updated.language,
    country: updated.country,
    productionCompany: updated.productionCompany,
    budgetLabel: updated.budgetLabel,
    filmingLocations: updated.filmingLocations,
    rating: updated.rating,
    ratingSource: updated.ratingSource,
    genres: updated.genres,
    publishing: {
      ...current.publishing,
      featureInHomeCarousel: updated.publishing.featureInHomeCarousel,
      featuredPosition: updated.publishing.featuredPosition,
      heroVideoId: updated.publishing.heroVideoId,
    },
    lastEditedAt: updated.lastEditedAt,
  };
}

function mergeLatestItems<T extends { id: string }>(
  submitted: T[],
  latest: T[],
) {
  const submittedIds = new Set(submitted.map((item) => item.id));
  return [
    ...submitted,
    ...latest.filter((item) => !submittedIds.has(item.id)),
  ];
}

function sameGenres(first: string[], second: string[]) {
  return JSON.stringify(first) === JSON.stringify(second);
}

function mergeMovieAfterUpdate(
  current: AdminMovieEditorState,
  submitted: AdminMovieEditorState,
  updated: AdminMovieEditorState,
): AdminMovieEditorState {
  const merged = mergePersistedMovieDetails(current, updated);
  return {
    ...merged,
    status:
      current.status === submitted.status ? updated.status : current.status,
    title: current.title === submitted.title ? updated.title : current.title,
    synopsis:
      current.synopsis === submitted.synopsis
        ? updated.synopsis
        : current.synopsis,
    runtimeMinutes:
      current.runtimeMinutes === submitted.runtimeMinutes
        ? updated.runtimeMinutes
        : current.runtimeMinutes,
    releaseDate:
      current.releaseDate === submitted.releaseDate
        ? updated.releaseDate
        : current.releaseDate,
    ageRating:
      current.ageRating === submitted.ageRating
        ? updated.ageRating
        : current.ageRating,
    language:
      current.language === submitted.language ? updated.language : current.language,
    country: current.country === submitted.country ? updated.country : current.country,
    productionCompany:
      current.productionCompany === submitted.productionCompany
        ? updated.productionCompany
        : current.productionCompany,
    budgetLabel:
      current.budgetLabel === submitted.budgetLabel
        ? updated.budgetLabel
        : current.budgetLabel,
    filmingLocations:
      current.filmingLocations === submitted.filmingLocations
        ? updated.filmingLocations
        : current.filmingLocations,
    rating: current.rating === submitted.rating ? updated.rating : current.rating,
    ratingSource:
      current.ratingSource === submitted.ratingSource
        ? updated.ratingSource
        : current.ratingSource,
    genres: sameGenres(current.genres, submitted.genres)
      ? updated.genres
      : current.genres,
    publishing:
      JSON.stringify(current.publishing) === JSON.stringify(submitted.publishing)
        ? merged.publishing
        : current.publishing,
  };
}

export function AdminMovieEditor({
  initialMovie,
}: {
  initialMovie: AdminMovieEditorState;
}) {
  const [movie, setMovie] = useState(initialMovie);
  const [savedMovie, setSavedMovie] = useState(initialMovie);
  const [saveError, setSaveError] = useState<string | null>(null);
  const createMovieMutation = useCreateAdminMovie();
  const updateMovieMutation = useUpdateAdminMovie();
  const releaseSlotMutation = useUpdateAdminMovie();
  const home = useHomeData();
  const queryClient = useQueryClient();
  const idempotencyRequest = useRef<{
    fingerprint: string;
    key: string;
  } | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToast();
  const hasUnsavedChanges =
    JSON.stringify(movie) !== JSON.stringify(savedMovie);
  const saveErrorMessage =
    saveError ??
    createMovieMutation.error?.message ??
    updateMovieMutation.error?.message ??
    null;
  const isSaving =
    createMovieMutation.isPending ||
    updateMovieMutation.isPending ||
    releaseSlotMutation.isPending;
  const isNewMovie =
    movie.dataAvailability === "local-draft" && !movie.publicSlug;
  const selectedTab = searchParams.get("tab");
  const activeTab: AdminMovieEditorTab = isAdminMovieEditorTab(selectedTab)
    ? selectedTab
    : "details";
  const canViewOnSite =
    !isNewMovie &&
    Boolean(movie.publicSlug) &&
    movie.status !== "draft" &&
    movie.status !== "archived";

  const tabCounts: Partial<Record<AdminMovieEditorTab, number>> = {
    media:
      movie.photoCount +
      movie.videoCount,
    "cast-crew": movie.creditCount,
    ...(movie.showtimeCount !== null
      ? { showtimes: movie.showtimeCount }
      : {}),
  };

  function changeTab(tab: AdminMovieEditorTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    const url = `${pathname}?${params.toString()}`;
    if (movie.dataAvailability === "local-draft" && movie.publicSlug) {
      window.history.replaceState(null, "", url);
    } else {
      router.replace(url, { scroll: false });
    }
  }

  function discardChanges() {
    setMovie(savedMovie);
    setSaveError(null);
    createMovieMutation.reset();
    updateMovieMutation.reset();
  }

  function updateMovie(nextMovie: AdminMovieEditorState) {
    setMovie(nextMovie);
    setSaveError(null);
    if (createMovieMutation.isError) createMovieMutation.reset();
    if (updateMovieMutation.isError) updateMovieMutation.reset();
  }

  function idempotencyKeyForPayload(payload: object) {
    const fingerprint = JSON.stringify(payload);
    if (idempotencyRequest.current?.fingerprint !== fingerprint) {
      idempotencyRequest.current = {
        fingerprint,
        key: crypto.randomUUID(),
      };
    }
    return idempotencyRequest.current.key;
  }

  function recordUploadedPhoto(photo: AdminMoviePhoto) {
    setMovie((currentMovie) =>
      currentMovie.photos.some((item) => item.id === photo.id)
        ? currentMovie
        : replaceAdminMoviePhotos(currentMovie, [
            ...currentMovie.photos,
            photo,
          ]),
    );
    setSavedMovie((currentMovie) =>
      currentMovie.photos.some((item) => item.id === photo.id)
        ? currentMovie
        : replaceAdminMoviePhotos(currentMovie, [
            ...currentMovie.photos,
            photo,
          ]),
    );
  }

  function recordUploadedPoster(poster: ImageAsset) {
    setMovie((currentMovie) => ({
      ...currentMovie,
      poster,
      posterFileName: null,
    }));
    setSavedMovie((currentMovie) => ({
      ...currentMovie,
      poster,
      posterFileName: null,
    }));
  }

  function recordDeletedPoster() {
    setMovie((currentMovie) => ({
      ...currentMovie,
      poster: null,
      posterFileName: null,
    }));
    setSavedMovie((currentMovie) => ({
      ...currentMovie,
      poster: null,
      posterFileName: null,
    }));
  }

  function recordUploadedVideo(video: AdminMovieVideo) {
    setMovie((currentMovie) =>
      currentMovie.videos.some((item) => item.id === video.id)
        ? currentMovie
        : replaceAdminMovieVideos(currentMovie, [
            ...currentMovie.videos,
            video,
          ]),
    );
    setSavedMovie((currentMovie) =>
      currentMovie.videos.some((item) => item.id === video.id)
        ? currentMovie
        : replaceAdminMovieVideos(currentMovie, [
            ...currentMovie.videos,
            video,
          ]),
    );
  }

  /** Photos the server already holds in this order and with this backdrop: not an unsaved change. */
  function recordSavedPhotos(photos: AdminMoviePhoto[]) {
    const apply = (currentMovie: AdminMovieEditorState) =>
      replaceAdminMoviePhotos(currentMovie, photos);
    setMovie(apply);
    setSavedMovie(apply);
  }

  /** Videos the server already holds in this order: not an unsaved change. */
  function recordSavedVideos(videos: AdminMovieVideo[]) {
    const apply = (currentMovie: AdminMovieEditorState) =>
      replaceAdminMovieVideos(currentMovie, videos);
    setMovie(apply);
    setSavedMovie(apply);
  }

  /** The home hero trailer the server now holds (a video id, or null). */
  function recordSavedHero(videoId: string | null) {
    const apply = (currentMovie: AdminMovieEditorState) => ({
      ...currentMovie,
      videos: currentMovie.videos.map((video) => ({ ...video, isHero: video.id === videoId })),
    });
    setMovie(apply);
    setSavedMovie(apply);
  }

  /** The backdrop the server now holds (a photo id, or null). */
  function recordSavedBackdrop(photoId: string | null) {
    const apply = (currentMovie: AdminMovieEditorState) => ({
      ...currentMovie,
      photos: currentMovie.photos.map((photo) => ({ ...photo, isBackdrop: photo.id === photoId })),
    });
    setMovie(apply);
    setSavedMovie(apply);
  }

  function recordUpdatedVideo(video: AdminMovieVideo) {
    const updateVideo = (currentMovie: AdminMovieEditorState) =>
      replaceAdminMovieVideos(
        currentMovie,
        currentMovie.videos.map((item) =>
          item.id === video.id ? video : item,
        ),
      );
    setMovie(updateVideo);
    setSavedMovie(updateVideo);
  }

  function saveChanges() {
    const submittedMovie = movie;
    setSaveError(null);

    if (isNewMovie) {
      const payloadResult = buildMovieDetailsPayload(movie);
      if (!payloadResult.ok) {
        setSaveError(payloadResult.message);
        return;
      }

      createMovieMutation.mutate(
        {
          payload: payloadResult.payload,
          idempotencyKey: idempotencyKeyForPayload(payloadResult.payload),
        },
        {
          onSuccess: (createdMovie) => {
            const savedDraft = {
              ...submittedMovie,
              id: createdMovie.id,
              publicSlug: createdMovie.slug,
              status: createdMovie.status,
              lastEditedAt: "Just now",
            };
            setSavedMovie(savedDraft);
            setMovie((currentMovie) => ({
              ...currentMovie,
              id: createdMovie.id,
              publicSlug: createdMovie.slug,
              status: createdMovie.status,
              lastEditedAt: "Just now",
            }));
            idempotencyRequest.current = null;
            const query = window.location.search;
            const hash = window.location.hash;
            window.history.replaceState(
              null,
              "",
              `/admin/movies/${encodeURIComponent(createdMovie.slug)}${query}${hash}`,
            );
            showToast({
              title: "Movie created",
              message:
                "Movie details were saved. You can now add the poster, photos, backdrop and videos; each saves as you add it.",
              variant: "info",
            });
          },
        },
      );
      return;
    }

    if (!movie.id) {
      setSaveError("This movie cannot be updated because its ID is missing.");
      return;
    }

    const payloadResult = buildMovieUpdatePayload(movie, savedMovie);
    if (!payloadResult.ok) {
      setSaveError(payloadResult.message);
      return;
    }

    if (Object.keys(payloadResult.payload).length === 0) {
      setSavedMovie(movie);
      showToast({
        title: "All changes are saved",
        message:
          "Media changes save as soon as you make them, so there was nothing left to send.",
        variant: "success",
      });
      return;
    }

    const movieId = movie.id;
    void (async () => {
      const position = payloadResult.payload.featuredPosition;
      if (typeof position === "number") {
        // The carousel slot may belong to another movie: move that one out first.
        const fresh = (await home.refetch()).data?.featured ?? home.data?.featured ?? [];
        const holder = carouselSlots(fresh, movieId).find(
          (slot) => slot.position === position,
        )?.holder;
        if (holder) {
          try {
            await releaseSlotMutation.mutateAsync({
              movieId: holder.id,
              payload: { featuredPosition: null },
              idempotencyKey: crypto.randomUUID(),
            });
          } catch (error) {
            setSaveError(
              `Couldn't free carousel slot ${position} from ${holder.title}: ${
                error instanceof Error ? error.message : "please try again."
              }`,
            );
            return;
          }
        }
      }
      sendUpdate(movieId);
    })();
  }

  function sendUpdate(movieId: number) {
    const submittedMovie = movie;
    const payloadResult = buildMovieUpdatePayload(movie, savedMovie);
    if (!payloadResult.ok) {
      setSaveError(payloadResult.message);
      return;
    }
    updateMovieMutation.mutate(
      {
        movieId,
        payload: payloadResult.payload,
        idempotencyKey: idempotencyKeyForPayload(payloadResult.payload),
      },
      {
        onSuccess: (updatedMovie) => {
          setSavedMovie((currentSavedMovie) => {
            const photos = mergeLatestItems(
              submittedMovie.photos,
              currentSavedMovie.photos,
            );
            const videos = mergeLatestItems(
              submittedMovie.videos,
              currentSavedMovie.videos,
            );
            const savedSnapshot = {
              ...submittedMovie,
              poster: currentSavedMovie.poster,
              posterFileName:
                currentSavedMovie.poster !== submittedMovie.poster
                  ? currentSavedMovie.posterFileName
                  : submittedMovie.posterFileName,
              photos,
              photoCount: photos.length,
              videos,
              videoCount: videos.length,
            };
            return mergePersistedMovieDetails(savedSnapshot, updatedMovie);
          });
          setMovie((currentMovie) =>
            mergeMovieAfterUpdate(currentMovie, submittedMovie, updatedMovie),
          );
          idempotencyRequest.current = null;

          if (updatedMovie.publicSlug !== submittedMovie.publicSlug) {
            const query = window.location.search;
            const hash = window.location.hash;
            window.history.replaceState(
              null,
              "",
              `/admin/movies/${encodeURIComponent(updatedMovie.publicSlug)}${query}${hash}`,
            );
          }

          if (
            "featuredPosition" in payloadResult.payload ||
            "heroVideoId" in payloadResult.payload ||
            "status" in payloadResult.payload
          ) {
            void queryClient.invalidateQueries({ queryKey: homeKeys.all });
          }
          showToast({
            title: "Movie saved",
            message:
              "featuredPosition" in payloadResult.payload
                ? payloadResult.payload.featuredPosition === null
                  ? "Saved. The movie is no longer in the home carousel."
                  : `Saved. The movie is in slot ${payloadResult.payload.featuredPosition} of the home carousel.`
                : "Your changes were saved.",
            variant: "success",
          });
        },
      },
    );
  }

  return (
    <div
      className={`mx-auto w-full max-w-[1500px] space-y-4 ${
        hasUnsavedChanges ? "pb-24" : ""
      }`}
    >
      <AdminMoviePrototypeNotice />

      <Link
        href="/admin/movies"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 transition hover:text-white"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Movies
      </Link>

      <section className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
        <AdminMovieArtwork
          tone={movie.artworkTone}
          image={movie.poster}
          title={movie.title || "New movie"}
          className="h-20 w-14 border border-white/10 sm:h-[92px] sm:w-[62px]"
        />
        <div className="min-w-0 flex-1">
          <h1 className="font-admin-display truncate text-4xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-5xl">
            {movie.title || "New movie"}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {movie.status !== "draft" && (
              <AdminMovieStatusBadge status={movie.status} />
            )}
            <span className="text-[10px] text-stone-500">
              {movie.publicSlug}
            </span>
            {!isNewMovie && (
              <span className="text-[10px] text-stone-500">
                Updated {movie.lastEditedAt} · editor not provided
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {canViewOnSite ? (
            <a
              href={`/movies/${movie.publicSlug}`}
              className="inline-flex min-h-9 items-center gap-2 border border-white/[0.14] bg-[#151311] px-3 text-xs font-medium text-stone-200 transition hover:border-white/30 hover:text-white"
            >
              <ExternalLink aria-hidden="true" className="size-3.5" />
              View on site
            </a>
          ) : (
            <span
              title="Draft and archived movies are not visible on the public site."
              className="inline-flex min-h-9 cursor-not-allowed items-center gap-2 border border-white/[0.08] px-3 text-xs text-stone-600"
            >
              <Eye aria-hidden="true" className="size-3.5" />
              View on site
            </span>
          )}
        </div>
      </section>

      <AdminMovieTabs
        activeTab={activeTab}
        counts={tabCounts}
        onChange={changeTab}
      />

      <div
        id="movie-tab-panel"
        role="tabpanel"
        aria-labelledby={`movie-tab-${activeTab}`}
        tabIndex={0}
        className="min-w-0 outline-none"
      >
        {activeTab === "details" && (
          <AdminMovieDetailsTab movie={movie} onChange={updateMovie} />
        )}
        {activeTab === "media" && (
          <AdminMovieMediaTab
            movie={movie}
            knownPhotoIds={savedMovie.photos.map((photo) => photo.id)}
            knownVideoIds={savedMovie.videos.map((video) => video.id)}
            onChange={updateMovie}
            onPosterUploaded={recordUploadedPoster}
            onPosterDeleted={recordDeletedPoster}
            onPhotoUploaded={recordUploadedPhoto}
            onPhotosSaved={recordSavedPhotos}
            onBackdropSaved={recordSavedBackdrop}
            onVideosSaved={recordSavedVideos}
            onHeroSaved={recordSavedHero}
            onVideoCreated={recordUploadedVideo}
            onVideoUpdated={recordUpdatedVideo}
          />
        )}
        {activeTab === "cast-crew" && (
          <AdminMovieCastCrewTab movie={movie} onChange={updateMovie} />
        )}
        {activeTab === "showtimes" && (
          <AdminMovieShowtimesTab movie={movie} />
        )}
        {activeTab === "publishing" && (
          <AdminMoviePublishingTab movie={movie} onChange={updateMovie} />
        )}
      </div>

      {hasUnsavedChanges && (
        <AdminUnsavedBar
          error={saveErrorMessage}
          pending={isSaving}
          saveLabel={isNewMovie ? "Create movie" : "Save movie"}
          onDiscard={discardChanges}
          onSave={saveChanges}
        />
      )}
    </div>
  );
}

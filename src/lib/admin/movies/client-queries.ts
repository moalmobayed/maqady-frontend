"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { ImageAsset } from "@/lib/home/types";
import { isAdminMoviesPage, mapAdminMovieDetails } from "./data";
import type {
  AdminMovieArchiveResult,
  AdminMovieCreatePayload,
  AdminMovieCreateResult,
  AdminMoviePhoto,
  AdminMoviePhotoKind,
  AdminMoviePhotoUpdatePayload,
  AdminMoviesPage,
  AdminMovieEditorState,
  AdminMovieVideo,
  AdminMovieVideoCreatePayload,
  AdminMovieVideoUpdatePayload,
  AdminMovieUpdatePayload,
} from "./types";

export const adminMovieKeys = {
  list: ["admin", "movies", "list"] as const,
};

async function fetchAdminMoviesPage(
  cursor: string | null,
): Promise<AdminMoviesPage> {
  const params = new URLSearchParams();
  if (cursor) params.set("cursor", cursor);

  const query = params.toString();
  const response = await fetch(
    query ? `/api/admin/movies?${query}` : "/api/admin/movies",
    {
      cache: "no-store",
      headers: { accept: "application/json" },
    },
  );
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "We couldn't load movies. Please try again.";
    throw new Error(message);
  }
  if (!isAdminMoviesPage(payload)) {
    throw new Error("The movies service returned an invalid page.");
  }

  return payload;
}

export function useAdminMoviesInfinite() {
  return useInfiniteQuery({
    queryKey: adminMovieKeys.list,
    queryFn: ({ pageParam }) => fetchAdminMoviesPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 0,
  });
}

export class AdminMovieArchiveError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly missingIds: number[] = [],
  ) {
    super(message);
    this.name = "AdminMovieArchiveError";
  }
}

function isPositiveIdArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every(
      (id) =>
        typeof id === "number" &&
        Number.isSafeInteger(id) &&
        id > 0,
    )
  );
}

function isAdminMovieArchiveResult(
  value: unknown,
): value is AdminMovieArchiveResult {
  if (
    typeof value !== "object" ||
    value === null ||
    !("archivedIds" in value) ||
    !("alreadyArchivedIds" in value) ||
    !isPositiveIdArray(value.archivedIds) ||
    !isPositiveIdArray(value.alreadyArchivedIds)
  ) {
    return false;
  }

  const allIds = [...value.archivedIds, ...value.alreadyArchivedIds];
  return new Set(allIds).size === allIds.length;
}

async function archiveAdminMovies(
  movieIds: number[],
): Promise<AdminMovieArchiveResult> {
  const response = await fetch("/api/admin/movies", {
    method: "PATCH",
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({ movieIds, status: "archived" }),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const body =
      typeof result === "object" && result !== null
        ? result
        : null;
    const message =
      body && "message" in body && typeof body.message === "string"
        ? body.message
        : "We couldn't archive the selected movies. Please try again.";
    const code =
      body && "code" in body && typeof body.code === "string"
        ? body.code
        : undefined;
    const details =
      body && "details" in body &&
      typeof body.details === "object" &&
      body.details !== null
        ? body.details
        : null;
    const missingIds =
      code === "NOT_FOUND" &&
      details &&
      "missingIds" in details &&
      isPositiveIdArray(details.missingIds)
        ? details.missingIds
        : [];
    throw new AdminMovieArchiveError(message, code, missingIds);
  }

  if (!isAdminMovieArchiveResult(result)) {
    throw new Error("The movies service returned an invalid archive result.");
  }

  const requestedIds = new Set(movieIds);
  const returnedIds = [
    ...result.archivedIds,
    ...result.alreadyArchivedIds,
  ];
  if (
    returnedIds.length !== requestedIds.size ||
    returnedIds.some((id) => !requestedIds.has(id))
  ) {
    throw new Error("The movies service returned incomplete archive results.");
  }

  return result;
}

export function useArchiveAdminMovies() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: archiveAdminMovies,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

async function deleteAdminMovie(movieId: number): Promise<void> {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}`,
    {
      method: "DELETE",
      cache: "no-store",
      credentials: "same-origin",
      headers: { accept: "application/json" },
    },
  );

  let result: unknown = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : response.status === 404
          ? "This movie could not be found."
          : "We couldn't delete this movie. Please try again.";
    throw new Error(message);
  }
}

export function useDeleteAdminMovie() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAdminMovie,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

type CreateAdminMovieInput = {
  payload: AdminMovieCreatePayload;
  idempotencyKey: string;
};

async function postAdminMovie({
  payload,
  idempotencyKey,
}: CreateAdminMovieInput): Promise<AdminMovieCreateResult> {
  const response = await fetch("/api/admin/movies", {
    method: "POST",
    cache: "no-store",
    credentials: "same-origin",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't create this movie. Please try again.";
    throw new Error(message);
  }

  if (
    typeof result !== "object" ||
    result === null ||
    !("id" in result) ||
    typeof result.id !== "number" ||
    !("slug" in result) ||
    typeof result.slug !== "string" ||
    !result.slug.trim() ||
    !("title" in result) ||
    typeof result.title !== "string" ||
    !result.title.trim() ||
    !("status" in result) ||
    (result.status !== "draft" &&
      result.status !== "coming_soon" &&
      result.status !== "now_showing" &&
      result.status !== "archived")
  ) {
    throw new Error("The movies service returned incomplete movie information.");
  }

  return {
    id: result.id,
    slug: result.slug,
    title: result.title,
    status: result.status,
  };
}

export function useCreateAdminMovie() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postAdminMovie,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

type UpdateAdminMovieInput = {
  movieId: number;
  payload: AdminMovieUpdatePayload;
  idempotencyKey: string;
};

function isUpdateErrorRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getAdminMovieUpdateErrorMessage(value: unknown) {
  const body = isUpdateErrorRecord(value) ? value : null;
  const message =
    body && typeof body.message === "string"
      ? body.message
      : "We couldn't update this movie. Please try again.";
  const details =
    body && isUpdateErrorRecord(body.details) ? body.details : null;
  const detailMessages: string[] = [];

  if (details && Array.isArray(details.fields)) {
    for (const fieldError of details.fields) {
      if (
        typeof fieldError === "object" &&
        fieldError !== null &&
        "field" in fieldError &&
        typeof fieldError.field === "string" &&
        "messages" in fieldError &&
        Array.isArray(fieldError.messages)
      ) {
        const messages = fieldError.messages.filter(
          (item: unknown): item is string => typeof item === "string",
        );
        if (messages.length > 0) {
          detailMessages.push(`${fieldError.field}: ${messages.join(" ")}`);
        }
      }
    }
  }

  if (
    body?.code === "MOVIE_NOT_PUBLISHABLE" &&
    details &&
    Array.isArray(details.missing)
  ) {
    const missing = details.missing.filter(
      (item: unknown): item is string => typeof item === "string",
    );
    if (missing.length > 0) {
      detailMessages.push(`Missing: ${missing.join(", ")}.`);
    }
  } else if (
    body?.code === "CONFLICT" &&
    details &&
    typeof details.from === "string" &&
    typeof details.to === "string"
  ) {
    detailMessages.push(
      `The backend rejected the status transition from ${details.from} to ${details.to}.`,
    );
  }

  return [message, ...detailMessages].join(" ");
}

async function patchAdminMovie({
  movieId,
  payload,
  idempotencyKey,
}: UpdateAdminMovieInput): Promise<AdminMovieEditorState> {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}`,
    {
      method: "PATCH",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    },
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(getAdminMovieUpdateErrorMessage(result));
  }

  if (
    typeof result !== "object" ||
    result === null ||
    !("slug" in result) ||
    typeof result.slug !== "string" ||
    !result.slug.trim()
  ) {
    throw new Error("The movies service returned incomplete movie details.");
  }

  try {
    return mapAdminMovieDetails(result, movieId, result.slug);
  } catch (error) {
    console.error("Admin movie update API response did not match its contract:", error);
    throw new Error("The movies service returned incomplete movie details.");
  }
}

export function useUpdateAdminMovie() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchAdminMovie,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

type UploadAdminMoviePhotoInput = {
  movieId: number;
  slug: string;
  file: File;
  kind: AdminMoviePhotoKind;
  caption?: string;
  idempotencyKey: string;
  knownPhotoIds: string[];
};

async function postAdminMoviePhoto({
  movieId,
  slug,
  file,
  kind,
  caption,
  idempotencyKey,
  knownPhotoIds,
}: UploadAdminMoviePhotoInput): Promise<AdminMoviePhoto> {
  const body = new FormData();
  body.append("kind", kind);
  if (caption?.trim()) body.append("caption", caption.trim());
  body.append("file", file, file.name);

  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/photos`,
    {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body,
    },
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't upload this photo. Please try again.";
    throw new Error(message);
  }

  let detail: ReturnType<typeof mapAdminMovieDetails>;
  try {
    detail = mapAdminMovieDetails(result, movieId, slug);
  } catch (error) {
    console.error("Admin photo upload API response did not match its contract:", error);
    throw new Error("The movies service returned incomplete photo details.");
  }

  const knownIds = new Set(knownPhotoIds);
  const uploadedPhoto = detail.photos.find((photo) => !knownIds.has(photo.id));
  if (!uploadedPhoto) {
    throw new Error("The movies service did not return the uploaded photo.");
  }
  return uploadedPhoto;
}

export function useUploadAdminMoviePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postAdminMoviePhoto,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

async function patchAdminMoviePhoto({
  movieId,
  slug,
  photoId,
  payload,
}: {
  movieId: number;
  slug: string;
  photoId: number;
  payload: AdminMoviePhotoUpdatePayload;
}): Promise<AdminMoviePhoto> {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/photos/${encodeURIComponent(String(photoId))}`,
    {
      method: "PATCH",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't update this photo. Please try again.";
    throw new Error(message);
  }

  let detail: ReturnType<typeof mapAdminMovieDetails>;
  try {
    detail = mapAdminMovieDetails(result, movieId, slug);
  } catch (error) {
    console.error("Admin photo update API response did not match its contract:", error);
    throw new Error("The movies service returned incomplete photo details.");
  }

  const updatedPhoto = detail.photos.find(
    (photo) => photo.id === String(photoId),
  );
  if (!updatedPhoto) {
    throw new Error("The movies service did not return the updated photo.");
  }
  return updatedPhoto;
}

export function useUpdateAdminMoviePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchAdminMoviePhoto,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

async function deleteAdminMoviePhoto(movieId: number, photoId: number) {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/photos/${encodeURIComponent(String(photoId))}`,
    {
      method: "DELETE",
      cache: "no-store",
      credentials: "same-origin",
      headers: { accept: "application/json" },
    },
  );

  let result: unknown = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't delete this photo. Please try again.";
    throw new Error(message);
  }
}

export function useDeleteAdminMoviePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      movieId,
      photoId,
    }: {
      movieId: number;
      photoId: number;
    }) => deleteAdminMoviePhoto(movieId, photoId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

type CreateAdminMovieVideoInput = {
  movieId: number;
  slug: string;
  payload: AdminMovieVideoCreatePayload;
  idempotencyKey: string;
  knownVideoIds: string[];
};

async function postAdminMovieVideo({
  movieId,
  slug,
  payload,
  idempotencyKey,
  knownVideoIds,
}: CreateAdminMovieVideoInput): Promise<AdminMovieVideo> {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/videos`,
    {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(payload),
    },
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't add this video. Please try again.";
    throw new Error(message);
  }

  let detail: ReturnType<typeof mapAdminMovieDetails>;
  try {
    detail = mapAdminMovieDetails(result, movieId, slug);
  } catch (error) {
    console.error("Admin video API response did not match its contract:", error);
    throw new Error("The movies service returned incomplete video details.");
  }

  const knownIds = new Set(knownVideoIds);
  const createdVideo = detail.videos.find((video) => !knownIds.has(video.id));
  if (!createdVideo) {
    throw new Error("The movies service did not return the added video.");
  }
  return createdVideo;
}

export function useCreateAdminMovieVideo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postAdminMovieVideo,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

async function patchAdminMovieVideo({
  movieId,
  slug,
  videoId,
  payload,
}: {
  movieId: number;
  slug: string;
  videoId: number;
  payload: AdminMovieVideoUpdatePayload;
}): Promise<AdminMovieVideo> {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/videos/${encodeURIComponent(String(videoId))}`,
    {
      method: "PATCH",
      cache: "no-store",
      credentials: "same-origin",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't update this video. Please try again.";
    throw new Error(message);
  }

  let detail: ReturnType<typeof mapAdminMovieDetails>;
  try {
    detail = mapAdminMovieDetails(result, movieId, slug);
  } catch (error) {
    console.error("Admin video update API response did not match its contract:", error);
    throw new Error("The movies service returned incomplete video details.");
  }

  const updatedVideo = detail.videos.find(
    (video) => video.id === String(videoId),
  );
  if (!updatedVideo) {
    throw new Error("The movies service did not return the updated video.");
  }
  return updatedVideo;
}

export function useUpdateAdminMovieVideo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: patchAdminMovieVideo,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

async function deleteAdminMovieVideo(movieId: number, videoId: number) {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/videos/${encodeURIComponent(String(videoId))}`,
    {
      method: "DELETE",
      cache: "no-store",
      credentials: "same-origin",
      headers: { accept: "application/json" },
    },
  );

  let result: unknown = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't delete this video. Please try again.";
    throw new Error(message);
  }
}

export function useDeleteAdminMovieVideo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      movieId,
      videoId,
    }: {
      movieId: number;
      videoId: number;
    }) => deleteAdminMovieVideo(movieId, videoId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

type UpdateAdminMoviePosterInput = {
  movieId: number;
  slug: string;
  file: File;
};

async function putAdminMoviePoster({
  movieId,
  slug,
  file,
}: UpdateAdminMoviePosterInput): Promise<ImageAsset> {
  const body = new FormData();
  body.append("file", file, file.name);

  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/poster`,
    {
      method: "PUT",
      cache: "no-store",
      credentials: "same-origin",
      headers: { accept: "application/json" },
      body,
    },
  );

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The movies service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't update this poster. Please try again.";
    throw new Error(message);
  }

  let detail: ReturnType<typeof mapAdminMovieDetails>;
  try {
    detail = mapAdminMovieDetails(result, movieId, slug);
  } catch (error) {
    console.error("Admin poster API response did not match its contract:", error);
    throw new Error("The movies service returned incomplete poster details.");
  }

  if (!detail.poster) {
    throw new Error("The movies service did not return the updated poster.");
  }
  return detail.poster;
}

export function useUpdateAdminMoviePoster() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: putAdminMoviePoster,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

async function deleteAdminMoviePoster(movieId: number) {
  const response = await fetch(
    `/api/admin/movies/${encodeURIComponent(String(movieId))}/poster`,
    {
      method: "DELETE",
      cache: "no-store",
      credentials: "same-origin",
      headers: { accept: "application/json" },
    },
  );

  let result: unknown = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "message" in result &&
      typeof result.message === "string"
        ? result.message
        : "We couldn't delete this poster. Please try again.";
    throw new Error(message);
  }
}

export function useDeleteAdminMoviePoster() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ movieId }: { movieId: number }) =>
      deleteAdminMoviePoster(movieId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminMovieKeys.list }),
  });
}

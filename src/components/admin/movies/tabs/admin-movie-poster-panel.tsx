"use client";

import { Upload } from "@/components/ui/icons";
import { useState, type ChangeEvent } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  useDeleteAdminMoviePoster,
  useUpdateAdminMoviePoster,
} from "@/lib/admin/movies/client-queries";
import type { AdminMovieEditorState } from "@/lib/admin/movies/types";
import { AdminMovieArtwork } from "../admin-movie-shared";
import { AdminMovieSectionHeading } from "../admin-movie-form-controls";

const maxPosterSizeBytes = 10 * 1024 * 1024;
const targetPosterAspectRatio = 2 / 3;

async function validatePosterFile(file: File): Promise<string | null> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") {
    return "Choose a JPG or PNG image.";
  }
  if (file.size === 0 || file.size > maxPosterSizeBytes) {
    return "Poster files must be larger than 0 and no more than 10 MB.";
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return "This file could not be decoded as an image.";
  }

  const { width, height } = bitmap;
  bitmap.close();
  if (width < 400 || height < 600) {
    return "Posters must be at least 400 × 600 pixels.";
  }
  if (Math.abs(width / height / targetPosterAspectRatio - 1) > 0.02) {
    return "Posters must use a 2:3 aspect ratio with no more than 2% tolerance.";
  }
  return null;
}

export function AdminMoviePosterPanel({
  movie,
  onPosterUploaded,
  onPosterDeleted,
}: {
  movie: AdminMovieEditorState;
  onPosterUploaded: (poster: NonNullable<AdminMovieEditorState["poster"]>) => void;
  onPosterDeleted: () => void;
}) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [retryable, setRetryable] = useState(false);
  const [validating, setValidating] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const posterMutation = useUpdateAdminMoviePoster();
  const deletePosterMutation = useDeleteAdminMoviePoster();
  const showToast = useToast();
  const isBusy =
    validating ||
    posterMutation.isPending ||
    deletePosterMutation.isPending;

  async function uploadPoster(file: File) {
    setSelectedFile(file);
    setUploadError("");
    setUploadSuccess("");
    setRetryable(false);
    setValidating(true);
    const validationError = await validatePosterFile(file);
    setValidating(false);
    if (validationError) {
      setUploadError(validationError);
      return;
    }
    if (!movie.id || !movie.publicSlug) {
      setUploadError("Create the movie before uploading a poster.");
      return;
    }

    try {
      const poster = await posterMutation.mutateAsync({
        movieId: movie.id,
        slug: movie.publicSlug,
        file,
      });
      onPosterUploaded(poster);
      setSelectedFile(null);
      setUploadSuccess("Poster uploaded successfully.");
    } catch (error) {
      setRetryable(true);
      setUploadError(
        error instanceof Error
          ? error.message
          : "We couldn't update this poster. Please try again.",
      );
    }
  }

  function selectPoster(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void uploadPoster(file);
    event.target.value = "";
  }

  async function deletePoster() {
    if (!movie.id || deletePosterMutation.isPending) return;
    setUploadError("");
    setUploadSuccess("");
    try {
      await deletePosterMutation.mutateAsync({ movieId: movie.id });
      onPosterDeleted();
      setDeleteConfirmOpen(false);
      showToast({
        title: "Poster deleted",
        message: "The movie poster was removed.",
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Poster removal failed",
        message:
          error instanceof Error
            ? error.message
            : "We couldn't delete this poster. Please try again.",
        variant: "error",
      });
    }
  }

  return (
    <section className="border border-white/[0.08] bg-[#151311] p-3">
      <AdminMovieSectionHeading title="Poster · 2:3" />
      <AdminMovieArtwork
        tone={movie.artworkTone}
        image={movie.poster}
        title={movie.title || "New movie"}
        className="mx-auto aspect-[2/3] w-full max-w-[190px] border border-white/10"
      />
      <label
        className={`mt-3 flex min-h-9 items-center justify-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-300 transition ${
          !movie.id || isBusy
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:border-orange-400/50 hover:text-white"
        }`}
      >
        <Upload aria-hidden="true" className="size-3.5" />
        {isBusy ? "Uploading poster..." : "Replace poster"}
        <input
          type="file"
          accept="image/png,image/jpeg"
          disabled={!movie.id || isBusy}
          onChange={selectPoster}
          className="sr-only"
        />
      </label>
      {movie.poster && (
        <button
          type="button"
          disabled={!movie.id || isBusy}
          onClick={() => setDeleteConfirmOpen(true)}
          className="mt-2 flex min-h-9 w-full items-center justify-center border border-red-400/25 px-3 text-xs text-red-300 transition hover:border-red-400/50 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Delete poster
        </button>
      )}
      {!movie.id && (
        <p className="mt-2 text-[10px] text-stone-500">
          Create the movie before uploading a poster.
        </p>
      )}
      {selectedFile && (isBusy || uploadError) && (
        <p className="mt-2 break-all text-[10px] text-stone-400">
          {selectedFile.name}
        </p>
      )}
      {uploadError && (
        <div className="mt-2 space-y-2">
          <p role="alert" className="text-[10px] text-red-300">
            {uploadError}
          </p>
          {selectedFile &&
            retryable &&
            !validating &&
            !posterMutation.isPending && (
              <button
                type="button"
                onClick={() => void uploadPoster(selectedFile)}
                className="text-[10px] font-semibold text-orange-200 hover:text-white"
              >
                Retry upload
              </button>
            )}
        </div>
      )}
      {uploadSuccess && (
        <p role="status" className="mt-2 text-[10px] text-emerald-300">
          {uploadSuccess}
        </p>
      )}
      <p className="mt-2 text-[10px] text-stone-500">
        JPG or PNG · at least 400 × 600 · 2:3 ratio ±2% · max 10 MB
      </p>
      <ConfirmationDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={() => void deletePoster()}
        title="Delete poster?"
        description="The poster will be permanently removed from this movie."
        confirmLabel="Delete poster"
        cancelLabel="Cancel"
        intent="danger"
        pending={deletePosterMutation.isPending}
      />
    </section>
  );
}

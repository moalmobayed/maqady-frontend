"use client";

import { ImageOff, Upload } from "@/components/ui/icons";
import { useState, type ChangeEvent } from "react";
import { useUploadAdminMoviePhoto } from "@/lib/admin/movies/client-queries";
import { validateAdminPhotoFile } from "@/lib/admin/photo-validation";
import type { AdminMovieEditorState, AdminMoviePhoto } from "@/lib/admin/movies/types";
import { AdminMovieArtwork } from "../admin-movie-shared";
import { AdminMovieSectionHeading } from "../admin-movie-form-controls";

/** The backend takes a backdrop of 16:9 (within 2 %) and at least 1280 × 720. */
const MIN_WIDTH = 1280;
const MIN_HEIGHT = 720;

async function backdropShapeError(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    bitmap.close();
    if (width < MIN_WIDTH || height < MIN_HEIGHT) {
      return `This image is ${width} × ${height}. A backdrop needs at least ${MIN_WIDTH} × ${MIN_HEIGHT}.`;
    }
    if (Math.abs(width / height / (16 / 9) - 1) > 0.02) {
      return `This image is ${width} × ${height}. A backdrop needs a 16:9 shape, like 1920 × 1080.`;
    }
    return null;
  } catch {
    return null;
  }
}

export function AdminMovieBackdropPanel({
  movie,
  knownPhotoIds,
  saving,
  onPhotoUploaded,
  onSetBackdrop,
}: {
  movie: AdminMovieEditorState;
  knownPhotoIds: string[];
  saving: boolean;
  onPhotoUploaded: (photo: AdminMoviePhoto) => void;
  onSetBackdrop: (photoId: string | null) => Promise<boolean>;
}) {
  const upload = useUploadAdminMoviePhoto();
  const [error, setError] = useState<string | null>(null);
  const backdrop = movie.photos.find((photo) => photo.isBackdrop) ?? null;
  const busy = saving || upload.isPending;
  const disabled = busy || movie.id === null || !movie.publicSlug;

  async function uploadBackdrop(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || movie.id === null || !movie.publicSlug) return;
    setError(null);
    const problem = (await validateAdminPhotoFile(file)) ?? (await backdropShapeError(file));
    if (problem) {
      setError(problem);
      return;
    }
    try {
      const photo = await upload.mutateAsync({
        movieId: movie.id,
        slug: movie.publicSlug,
        file,
        kind: "still",
        idempotencyKey: crypto.randomUUID(),
        knownPhotoIds,
      });
      onPhotoUploaded(photo);
      await onSetBackdrop(photo.id);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "We couldn't upload this image.");
    }
  }

  return (
    <section className="border border-white/[0.08] bg-[#151311] p-3">
      <AdminMovieSectionHeading
        title="Backdrop · 16:9"
        aside={
          <span className="text-[10px] text-stone-500">
            Shown behind the title and on the home carousel
          </span>
        }
      />
      {backdrop ? (
        <AdminMovieArtwork
          image={backdrop.image}
          tone={backdrop.artworkTone}
          title={`${movie.title || "Movie"} backdrop`}
          className="aspect-video w-full border border-white/10"
          decorative
        />
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 border border-dashed border-white/[0.14] bg-[#100e0d] text-center text-xs text-stone-500">
          <ImageOff aria-hidden="true" className="size-6" />
          No backdrop yet
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label
          className={`inline-flex min-h-9 items-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-300 ${
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-orange-400/50 hover:text-white"
          }`}
        >
          <Upload aria-hidden="true" className="size-3.5" />
          {upload.isPending ? "Uploading…" : backdrop ? "Replace backdrop" : "Upload backdrop"}
          <input
            type="file"
            accept="image/png,image/jpeg"
            disabled={disabled}
            onChange={uploadBackdrop}
            className="sr-only"
          />
        </label>
        {backdrop && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setError(null);
              void onSetBackdrop(null);
            }}
            className="inline-flex min-h-9 items-center px-3 text-xs text-red-300 hover:text-red-200 disabled:opacity-50"
          >
            Remove backdrop
          </button>
        )}
        <span className="text-[10px] leading-4 text-stone-500">
          JPG or PNG · 16:9 · at least {MIN_WIDTH} × {MIN_HEIGHT}. Or pick a 16:9 photo below with “Set as backdrop”.
        </span>
      </div>
      {movie.id === null && (
        <p className="mt-2 text-[10px] text-amber-100/80">Create the movie before adding a backdrop.</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {error}
        </p>
      )}
    </section>
  );
}

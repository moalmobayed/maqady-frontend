"use client";

import {
  ArrowDown,
  ArrowUp,
  Check,
  ImagePlus,
  Pencil,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  useDeleteAdminMoviePhoto,
  useUpdateAdminMoviePhoto,
  useUploadAdminMoviePhoto,
} from "@/lib/admin/movies/client-queries";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import {
  isSupportedAdminMoviePhoto,
  replaceAdminMoviePhotos,
} from "@/lib/admin/movies/editor-state";
import { moveAdminMovieItem } from "@/lib/admin/movies/queries";
import type {
  AdminMovieEditorState,
  AdminMoviePhoto,
  AdminMoviePhotoKind,
} from "@/lib/admin/movies/types";
import { AdminMovieArtwork } from "../admin-movie-shared";
import { AdminMovieSectionHeading } from "../admin-movie-form-controls";

const maxPhotoSizeBytes = 10 * 1024 * 1024;
const maxPhotoPixels = 40_000_000;

type UploadStatus = "validating" | "queued" | "uploading" | "success" | "error";
type PhotoUpload = {
  id: string;
  file: File;
  kind: AdminMoviePhotoKind;
  idempotencyKey: string;
  status: UploadStatus;
  retryable?: boolean;
  error?: string;
};

function isAdminMoviePhotoKind(value: string): value is AdminMoviePhotoKind {
  return value === "still" || value === "behind_the_scenes";
}

async function validatePhotoFile(file: File): Promise<string | null> {
  if (!isSupportedAdminMoviePhoto(file)) {
    return "Choose a JPG or PNG image.";
  }
  if (file.size === 0 || file.size > maxPhotoSizeBytes) {
    return "Photo files must be larger than 0 and no more than 10 MB.";
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return "This file could not be decoded as an image.";
  }

  const pixelCount = bitmap.width * bitmap.height;
  bitmap.close();
  if (pixelCount > maxPhotoPixels) {
    return "Photos must be 40 megapixels or smaller.";
  }
  return null;
}

export function AdminMoviePhotoGallery({
  movie,
  knownPhotoIds: knownPhotoIdsFromSavedMovie,
  onChange,
  onPhotoUploaded,
}: {
  movie: AdminMovieEditorState;
  knownPhotoIds: string[];
  onChange: (movie: AdminMovieEditorState) => void;
  onPhotoUploaded: (photo: AdminMoviePhoto) => void;
}) {
  const [uploads, setUploads] = useState<PhotoUpload[]>([]);
  const [photoKind, setPhotoKind] = useState<AdminMoviePhotoKind>("still");
  const [processing, setProcessing] = useState(false);
  const [photoToDelete, setPhotoToDelete] = useState<AdminMoviePhoto | null>(null);
  const [photoToEdit, setPhotoToEdit] = useState<AdminMoviePhoto | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoKindToEdit, setPhotoKindToEdit] =
    useState<AdminMoviePhotoKind>("still");
  const [replacementPhotoFile, setReplacementPhotoFile] =
    useState<File | null>(null);
  const uploadMutation = useUploadAdminMoviePhoto();
  const deleteMutation = useDeleteAdminMoviePhoto();
  const updateMutation = useUpdateAdminMoviePhoto();
  const showToast = useToast();
  const processingRef = useRef(false);
  const knownPhotoIds = useRef(new Set(knownPhotoIdsFromSavedMovie));

  function updatePhotos(photos: AdminMoviePhoto[]) {
    onChange(replaceAdminMoviePhotos(movie, photos));
  }

  function openPhotoEditor(photo: AdminMoviePhoto) {
    setPhotoToEdit(photo);
    setPhotoCaption(photo.caption ?? "");
    setPhotoKindToEdit(photo.kind);
    setReplacementPhotoFile(null);
  }

  async function savePhotoEdits() {
    if (
      !photoToEdit ||
      !movie.id ||
      updateMutation.isPending ||
      uploadMutation.isPending ||
      deleteMutation.isPending
    ) return;
    const photoId = Number(photoToEdit.id);
    if (!Number.isSafeInteger(photoId) || photoId <= 0) {
      showToast({
        title: "Photo update failed",
        message: "This photo has an invalid ID.",
        variant: "error",
      });
      return;
    }

    try {
      if (replacementPhotoFile) {
        const validationError =
          await validatePhotoFile(replacementPhotoFile);
        if (validationError) {
          showToast({
            title: "Photo replacement failed",
            message: validationError,
            variant: "error",
          });
          return;
        }

        const replacement = await uploadMutation.mutateAsync({
          movieId: movie.id,
          slug: movie.publicSlug,
          file: replacementPhotoFile,
          kind: photoKindToEdit,
          caption: photoCaption.trim() || undefined,
          idempotencyKey: crypto.randomUUID(),
          knownPhotoIds: [...knownPhotoIds.current],
        });

        knownPhotoIds.current.add(replacement.id);
        await deleteMutation.mutateAsync({
          movieId: movie.id,
          photoId,
        });
        knownPhotoIds.current.delete(photoToEdit.id);
        onPhotoUploaded(replacement);
        updatePhotos(
          movie.photos.map((photo) =>
            photo.id === photoToEdit.id ? replacement : photo,
          ),
        );
        setPhotoToEdit(null);
        setReplacementPhotoFile(null);
        showToast({
          title: "Photo replaced",
          message: "The image and photo details were saved.",
          variant: "success",
        });
        return;
      }

      const updatedPhoto = await updateMutation.mutateAsync({
        movieId: movie.id,
        slug: movie.publicSlug,
        photoId,
        payload: {
          kind: photoKindToEdit,
          caption: photoCaption.trim() || null,
        },
      });
      updatePhotos(
        movie.photos.map((photo) =>
          photo.id === photoToEdit.id ? updatedPhoto : photo,
        ),
      );
      setPhotoToEdit(null);
      showToast({
        title: "Photo updated",
        message: "The photo details were saved.",
        variant: "success",
      });
    } catch (error) {
      showToast({
        title: "Photo update failed",
        message:
          error instanceof Error
            ? error.message
            : "We couldn't update this photo. Please try again.",
        variant: "error",
      });
    }
  }

  async function removePhoto(photo: AdminMoviePhoto) {
    if (processing || deleteMutation.isPending) return;

    if (knownPhotoIds.current.has(photo.id) && movie.id) {
      const photoId = Number(photo.id);
      if (!Number.isSafeInteger(photoId) || photoId <= 0) {
        showToast({
          title: "Photo removal failed",
          message: "This photo has an invalid ID.",
          variant: "error",
        });
        return;
      }

      try {
        await deleteMutation.mutateAsync({
          movieId: movie.id,
          photoId,
        });
        knownPhotoIds.current.delete(photo.id);
        updatePhotos(movie.photos.filter((item) => item.id !== photo.id));
        showToast({
          title: "Photo deleted",
          message: `${photo.title} was removed from the movie.`,
          variant: "success",
        });
      } catch (error) {
        showToast({
          title: "Photo removal failed",
          message:
            error instanceof Error
              ? error.message
              : "We couldn't delete this photo. Please try again.",
          variant: "error",
        });
      }
      return;
    }

    updatePhotos(movie.photos.filter((item) => item.id !== photo.id));
  }

  function updateUpload(id: string, updates: Partial<PhotoUpload>) {
    setUploads((currentUploads) =>
      currentUploads.map((upload) =>
        upload.id === id ? { ...upload, ...updates } : upload,
      ),
    );
  }

  async function processUploads(entries: PhotoUpload[]) {
    if (!movie.id || !movie.publicSlug || processingRef.current) return;

    processingRef.current = true;
    setProcessing(true);
    try {
      for (const entry of entries) {
        updateUpload(entry.id, {
          status: "validating",
          retryable: false,
          error: undefined,
        });
        const validationError = await validatePhotoFile(entry.file);
        if (validationError) {
          updateUpload(entry.id, {
            status: "error",
            retryable: false,
            error: validationError,
          });
          continue;
        }

        updateUpload(entry.id, { status: "queued" });
        updateUpload(entry.id, { status: "uploading" });
        try {
          const photo = await uploadMutation.mutateAsync({
            movieId: movie.id,
            slug: movie.publicSlug,
            file: entry.file,
            kind: entry.kind,
            idempotencyKey: entry.idempotencyKey,
            knownPhotoIds: [...knownPhotoIds.current],
          });
          knownPhotoIds.current.add(photo.id);
          onPhotoUploaded(photo);
          updateUpload(entry.id, {
            status: "success",
            retryable: false,
            error: undefined,
          });
        } catch (error) {
          updateUpload(entry.id, {
            status: "error",
            retryable: true,
            error:
              error instanceof Error
                ? error.message
                : "We couldn't upload this photo. Please try again.",
          });
        }
      }
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  function addPhotoFiles(files: File[]) {
    if (files.length === 0) return;
    if (!movie.id || !movie.publicSlug || processingRef.current) return;

    const newUploads = files.map(
      (file): PhotoUpload => ({
        id: crypto.randomUUID(),
        file,
        kind: photoKind,
        idempotencyKey: crypto.randomUUID(),
        status: "queued",
      }),
    );
    setUploads((currentUploads) => [...currentUploads, ...newUploads]);
    void processUploads(newUploads);
  }

  function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    addPhotoFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function dropPhotos(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (uploadDisabled) return;
    addPhotoFiles(Array.from(event.dataTransfer.files));
  }

  const uploadDisabled = !movie.id || !movie.publicSlug || processing;

  return (
    <section className="border border-white/[0.08] bg-[#151311]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <div>
          <AdminMovieSectionHeading
            title="Photos"
            aside={
              <span className="text-[10px] font-medium text-stone-500">
                {movie.photoCount}
              </span>
            }
          />
          <p className="text-[10px] text-stone-500">
            Upload JPG or PNG photos up to 10 MB and 40 megapixels. Reordering,
            removal, and backdrop selection are local previews.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-[10px] text-stone-400">
            Type
            <select
              value={photoKind}
              onChange={(event) => {
                if (isAdminMoviePhotoKind(event.target.value)) {
                  setPhotoKind(event.target.value);
                }
              }}
              disabled={uploadDisabled}
              className="min-h-8 border border-white/[0.12] bg-[#100e0d] px-2 text-xs text-stone-200 disabled:opacity-50"
            >
              <option value="still">Still</option>
              <option value="behind_the_scenes">Behind the scenes</option>
            </select>
          </label>
          <label
            className={`inline-flex min-h-8 items-center gap-1.5 bg-primary px-3 text-xs font-semibold text-primary-foreground ${
              uploadDisabled
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer hover:bg-accent"
            }`}
          >
            <ImagePlus aria-hidden="true" className="size-3.5" />
            Upload photos
            <input
              type="file"
              accept="image/png,image/jpeg"
              multiple
              disabled={uploadDisabled}
              onChange={addPhotos}
              className="sr-only"
            />
          </label>
        </div>
      </div>
      {!movie.id && (
        <p className="border-b border-white/[0.07] px-4 py-2 text-[10px] text-amber-100/80">
          Create the movie before uploading photos.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {movie.photos.map((photo, index) => (
          <div
            key={photo.id}
            className="group relative border border-white/[0.08] bg-[#100e0d] p-1.5"
          >
            <AdminMovieArtwork
              image={photo.image}
              tone={photo.artworkTone}
              title={photo.caption?.trim() || photo.image.alt || photo.title}
              className="aspect-[4/3] w-full"
              decorative
            />
            <div className="flex min-h-8 items-center justify-between gap-1 pt-1.5">
              <span className="min-w-0 truncate text-[10px] text-stone-300">
                {photo.title}
              </span>
              {photo.isBackdrop && (
                <span className="shrink-0 bg-orange-500 px-1 text-[8px] font-semibold uppercase text-black">
                  Backdrop
                </span>
              )}
            </div>
            <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between">
              <span className="bg-black/75 px-1.5 py-0.5 text-[9px] text-white">
                {index + 1}
              </span>
              <div className="flex gap-0.5 opacity-100 sm:opacity-0 sm:transition group-hover:opacity-100 group-focus-within:opacity-100">
                <button
                  type="button"
                  aria-label={`Move ${photo.title} earlier`}
                  disabled={processing || index === 0}
                  onClick={() =>
                    updatePhotos(moveAdminMovieItem(movie.photos, index, -1))
                  }
                  className="inline-flex size-6 items-center justify-center bg-black/75 text-white disabled:opacity-30"
                >
                  <ArrowUp aria-hidden="true" className="size-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${photo.title} later`}
                  disabled={processing || index === movie.photos.length - 1}
                  onClick={() =>
                    updatePhotos(moveAdminMovieItem(movie.photos, index, 1))
                  }
                  className="inline-flex size-6 items-center justify-center bg-black/75 text-white disabled:opacity-30"
                >
                  <ArrowDown aria-hidden="true" className="size-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Edit ${photo.title}`}
                  disabled={processing}
                  onClick={() => openPhotoEditor(photo)}
                  className="inline-flex size-6 items-center justify-center bg-black/75 text-white hover:text-orange-300 disabled:opacity-30"
                >
                  <Pencil aria-hidden="true" className="size-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${photo.title}`}
                  disabled={processing || deleteMutation.isPending}
                  onClick={() => setPhotoToDelete(photo)}
                  className="inline-flex size-6 items-center justify-center bg-black/75 text-white hover:text-red-300 disabled:opacity-30"
                >
                  <Trash2 aria-hidden="true" className="size-3" />
                </button>
              </div>
            </div>
            <button
              type="button"
              aria-pressed={photo.isBackdrop}
              disabled={processing}
              onClick={() =>
                updatePhotos(
                  movie.photos.map((item) => ({
                    ...item,
                    isBackdrop: item.id === photo.id,
                  })),
                )
              }
              className="mt-1 inline-flex min-h-6 w-full items-center justify-center gap-1 border border-white/[0.08] text-[9px] text-stone-400 hover:text-white disabled:opacity-50"
            >
              {photo.isBackdrop && <Check aria-hidden="true" className="size-3" />}
              Set as backdrop
            </button>
          </div>
        ))}
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={dropPhotos}
          className={`flex aspect-[4/3] flex-col items-center justify-center gap-2 border border-dashed border-white/[0.16] bg-[#100e0d] text-center text-xs text-stone-400 transition ${
            uploadDisabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:border-orange-400/50 hover:text-orange-200"
          }`}
        >
          <Upload aria-hidden="true" className="size-5" />
          Upload photos
          <span className="text-[9px] text-stone-600">or drop files here</span>
          <input
            type="file"
            accept="image/png,image/jpeg"
            multiple
            disabled={uploadDisabled}
            onChange={addPhotos}
            className="sr-only"
          />
        </label>
        {uploads.map((upload) => (
          <div
            key={upload.id}
            className="col-span-full flex flex-wrap items-center justify-between gap-2 border border-white/[0.08] px-3 py-2 text-[10px]"
          >
            <div className="min-w-0">
              <p className="truncate text-stone-200">{upload.file.name}</p>
              {upload.error && (
                <p role="alert" className="mt-1 text-red-300">
                  {upload.error}
                </p>
              )}
              {!upload.error && (
                <p
                  aria-live="polite"
                  className={
                    upload.status === "success"
                      ? "mt-1 text-emerald-300"
                      : "mt-1 text-stone-500"
                  }
                >
                  {upload.status === "validating"
                    ? "Validating image..."
                    : upload.status === "queued"
                      ? "Waiting to upload..."
                      : upload.status === "uploading"
                        ? "Uploading..."
                        : upload.status === "success"
                          ? "Uploaded"
                          : ""}
                </p>
              )}
            </div>
            {upload.status === "success" ? (
              <Check
                aria-hidden="true"
                className="size-4 text-emerald-300"
              />
            ) : upload.status === "error" &&
              upload.retryable &&
              !processing ? (
              <button
                type="button"
                onClick={() => void processUploads([upload])}
                className="inline-flex min-h-7 items-center gap-1 border border-white/[0.14] px-2 text-stone-200 hover:bg-white/[0.05]"
              >
                <RotateCcw aria-hidden="true" className="size-3" />
                Retry
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <Modal
        open={photoToEdit !== null}
        onClose={() => setPhotoToEdit(null)}
        title={`Edit ${photoToEdit?.title ?? "photo"}`}
        description="Update the photo caption and media type."
        size="sm"
      >
        <div className="space-y-4 p-5">
          <label className="block text-xs font-medium text-stone-300">
            Replace image
            <input
              type="file"
              accept="image/png,image/jpeg"
              disabled={
                updateMutation.isPending ||
                uploadMutation.isPending ||
                deleteMutation.isPending
              }
              onChange={(event) => {
                setReplacementPhotoFile(
                  event.target.files?.[0] ?? null,
                );
                event.target.value = "";
              }}
              className="mt-2 block min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 py-2 text-xs text-stone-300 file:mr-3 file:border-0 file:bg-primary file:px-3 file:py-1 file:text-xs file:font-semibold file:text-primary-foreground"
            />
          </label>
          {replacementPhotoFile && (
            <p className="break-all text-[10px] text-stone-400">
              Selected: {replacementPhotoFile.name}
            </p>
          )}
          <label className="block text-xs font-medium text-stone-300">
            Caption
            <input
              value={photoCaption}
              onChange={(event) => setPhotoCaption(event.target.value)}
              maxLength={200}
              className="mt-2 min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 text-sm text-stone-100"
              placeholder="Photo caption"
            />
          </label>
          <label className="block text-xs font-medium text-stone-300">
            Photo type
            <select
              value={photoKindToEdit}
              onChange={(event) => {
                if (
                  event.target.value === "still" ||
                  event.target.value === "behind_the_scenes"
                ) {
                  setPhotoKindToEdit(event.target.value);
                }
              }}
              className="mt-2 min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 text-sm text-stone-100"
            >
              <option value="still">Still</option>
              <option value="behind_the_scenes">Behind the scenes</option>
            </select>
          </label>
          <p className="text-[10px] leading-5 text-stone-500">
            Select an optional replacement image. JPG or PNG, up to 10 MB and 40 megapixels.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPhotoToEdit(null)}
              className="min-h-9 border border-white/[0.15] px-3 text-xs font-semibold text-stone-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void savePhotoEdits()}
              disabled={
                updateMutation.isPending ||
                uploadMutation.isPending ||
                deleteMutation.isPending
              }
              aria-busy={
                updateMutation.isPending ||
                uploadMutation.isPending ||
                deleteMutation.isPending
              }
              className="min-h-9 bg-primary px-3 text-xs font-semibold text-primary-foreground"
            >
              {updateMutation.isPending ||
              uploadMutation.isPending ||
              deleteMutation.isPending
                ? "Saving..."
                : "Save changes"}
            </button>
          </div>
        </div>
      </Modal>
      <ConfirmationDialog
        open={photoToDelete !== null}
        onClose={() => setPhotoToDelete(null)}
        onConfirm={() => {
          if (!photoToDelete || deleteMutation.isPending) return;
          void removePhoto(photoToDelete).finally(() => setPhotoToDelete(null));
        }}
        title={`Delete ${photoToDelete?.title ?? "photo"}?`}
        description="This photo will be permanently removed from the movie."
        confirmLabel="Delete photo"
        cancelLabel="Cancel"
        intent="danger"
        pending={deleteMutation.isPending}
      />
    </section>
  );
}

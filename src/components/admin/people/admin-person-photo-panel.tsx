"use client";

import { ImagePlus, LoaderCircle, Trash2, UserRound, X } from "@/components/ui/icons";
import { useRef, useState, type ChangeEvent } from "react";
import { MediaImage } from "@/components/home/media-image";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import type { ImageAsset } from "@/lib/home/types";
import {
  useDeleteAdminPersonPhoto,
  useUploadAdminPersonPhoto,
} from "@/lib/admin/people/client-queries";
import {
  PERSON_PHOTO_HELP,
  validatePersonPhotoFile,
} from "@/lib/admin/people/photo-validation";
import type { AdminPersonDetail } from "@/lib/admin/people/types";

/** A photo picked on the "New person" page, uploaded once the person exists. */
export type PendingPersonPhoto = { file: File; url: string };

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function AdminPersonPhotoPanel({
  person,
  name,
  disabled,
  pendingPhoto,
  onPendingPhotoChange,
}: {
  /** The saved person, or null on the "New person" page. */
  person: AdminPersonDetail | null;
  /** The name as currently typed, for the initials and alt text. */
  name: string;
  disabled: boolean;
  pendingPhoto: PendingPersonPhoto | null;
  onPendingPhotoChange: (photo: PendingPersonPhoto | null) => void;
}) {
  const showToast = useToast();
  const uploadMutation = useUploadAdminPersonPhoto();
  const deleteMutation = useDeleteAdminPersonPhoto();
  const uploadOperation = useRef<{ file: File; key: string } | null>(null);
  const deleteKey = useRef<string | null>(null);
  const [photo, setPhoto] = useState<ImageAsset | null>(person?.photo ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validating, setValidating] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [retryable, setRetryable] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const isBusy =
    validating || uploadMutation.isPending || deleteMutation.isPending;
  const shownPhoto = person ? photo : null;
  const previewUrl = person ? null : pendingPhoto?.url ?? null;
  const hasPhoto = Boolean(shownPhoto || previewUrl);
  const pickerLabel = uploadMutation.isPending
    ? "Uploading photo..."
    : validating
      ? "Checking image..."
      : hasPhoto
        ? "Replace photo"
        : "Add photo";

  async function uploadPhoto(file: File) {
    if (!person) return;
    let operation = uploadOperation.current;
    if (!operation || operation.file !== file) {
      operation = { file, key: crypto.randomUUID() };
      uploadOperation.current = operation;
    }

    setUploadError("");
    setUploadSuccess("");
    setRetryable(false);
    try {
      const updated = await uploadMutation.mutateAsync({
        personId: person.id,
        file,
        idempotencyKey: operation.key,
      });
      uploadOperation.current = null;
      setPhoto(updated.photo);
      setSelectedFile(null);
      setUploadSuccess(hasPhoto ? "Photo replaced." : "Photo uploaded.");
    } catch (error) {
      setRetryable(true);
      setUploadError(
        error instanceof Error
          ? error.message
          : "We couldn't upload this photo. Please try again.",
      );
    }
  }

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isBusy) return;

    setSelectedFile(file);
    setUploadError("");
    setUploadSuccess("");
    setRetryable(false);
    setValidating(true);
    const validationError = await validatePersonPhotoFile(file);
    setValidating(false);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    if (person) {
      await uploadPhoto(file);
      return;
    }
    setSelectedFile(null);
    onPendingPhotoChange({ file, url: URL.createObjectURL(file) });
  }

  async function deletePhoto() {
    if (!person || deleteMutation.isPending) return;
    deleteKey.current ??= crypto.randomUUID();
    setDeleteError("");
    try {
      await deleteMutation.mutateAsync({
        personId: person.id,
        idempotencyKey: deleteKey.current,
      });
      deleteKey.current = null;
      setPhoto(null);
      setUploadError("");
      setUploadSuccess("");
      setDeleteConfirmOpen(false);
      showToast({
        title: "Photo deleted",
        message: `${person.fullName}'s photo was removed.`,
        variant: "success",
      });
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "We couldn't delete this photo. Please try again.",
      );
    }
  }

  return (
    <section className="flex flex-col border border-white/[0.08] bg-[#151311] p-3">
      <h2 className="font-admin-display mb-4 text-xl font-semibold uppercase tracking-wide text-stone-100">
        Photo · square
      </h2>
      <div className="relative mx-auto size-36 overflow-hidden rounded-full border border-white/10 bg-[#25211e]">
        {previewUrl ? (
          // A local blob: preview, which MediaImage (remote URLs only) rejects.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover"
          />
        ) : shownPhoto ? (
          <MediaImage
            image={shownPhoto}
            alt={name ? `${name} portrait` : "Person portrait"}
            className="size-full rounded-full"
            decorative
          />
        ) : (
          <span className="font-admin-display flex size-full items-center justify-center bg-gradient-to-br from-sky-900/50 via-violet-950/40 to-orange-950/40 text-4xl font-bold text-stone-100">
            {name.trim() ? initials(name) : <UserRound aria-hidden="true" />}
          </span>
        )}
        {uploadMutation.isPending && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/55">
            <LoaderCircle
              aria-hidden="true"
              className="size-6 animate-spin text-orange-200"
            />
          </span>
        )}
      </div>

      <label
        className={`mt-4 flex min-h-9 items-center justify-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-300 transition focus-within:border-orange-400/70 ${
          isBusy || disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:border-orange-400/50 hover:text-white"
        }`}
      >
        {isBusy ? (
          <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
        ) : (
          <ImagePlus aria-hidden="true" className="size-3.5" />
        )}
        {pickerLabel}
        <input
          type="file"
          accept="image/jpeg,image/png"
          disabled={isBusy || disabled}
          onChange={(event) => void selectPhoto(event)}
          className="sr-only"
        />
      </label>

      {person && photo && (
        <button
          type="button"
          disabled={isBusy || disabled}
          onClick={() => {
            setDeleteError("");
            setDeleteConfirmOpen(true);
          }}
          className="mt-2 flex min-h-9 w-full items-center justify-center gap-2 border border-red-400/25 px-3 text-xs text-red-300 transition hover:border-red-400/50 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
          Delete photo
        </button>
      )}
      {!person && pendingPhoto && (
        <button
          type="button"
          disabled={isBusy || disabled}
          onClick={() => onPendingPhotoChange(null)}
          className="mt-2 flex min-h-9 w-full items-center justify-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-400 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X aria-hidden="true" className="size-3.5" />
          Remove photo
        </button>
      )}

      {!person && (
        <p className="mt-2 text-[10px] leading-4 text-stone-500">
          {pendingPhoto
            ? "This photo is uploaded when you create the person."
            : "Pick a photo now; it is uploaded when you create the person."}
        </p>
      )}
      {selectedFile && (isBusy || uploadError) && (
        <p className="mt-2 break-all text-[10px] text-stone-400">
          {selectedFile.name}
        </p>
      )}
      {uploadError && (
        <div className="mt-2 space-y-2">
          <p role="alert" className="text-[10px] leading-4 text-red-300">
            {uploadError}
          </p>
          {person && selectedFile && retryable && !isBusy && (
            <button
              type="button"
              onClick={() => void uploadPhoto(selectedFile)}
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
      <p className="mt-2 text-[10px] leading-4 text-stone-500">
        {PERSON_PHOTO_HELP}
      </p>

      <ConfirmationDialog
        open={deleteConfirmOpen}
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteConfirmOpen(false);
        }}
        onConfirm={() => void deletePhoto()}
        title="Delete photo?"
        description="The saved photo will be permanently removed from this person."
        confirmLabel="Delete photo"
        cancelLabel="Cancel"
        intent="danger"
        pending={deleteMutation.isPending}
      >
        {deleteError && (
          <p role="alert" className="text-sm text-red-300">
            {deleteError}
          </p>
        )}
      </ConfirmationDialog>
    </section>
  );
}

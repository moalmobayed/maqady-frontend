"use client";

import {
  AlertCircle,
  ArrowLeft,
  ImagePlus,
  Link2,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import { MediaImage } from "@/components/home/media-image";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import { validateAdminPhotoFile } from "@/lib/admin/photo-validation";
import {
  isAdminPersonCreated,
  isAdminPersonDetail,
  type AdminPersonDetail,
} from "@/lib/admin/people/types";
import { isValidHttpUrl } from "@/lib/admin/people/payload-validation";

const roleOptions = [
  "Actor",
  "Voice",
  "Director",
  "Writer",
  "Producer",
  "Cinematographer",
  "Composer",
] as const;

const roleIds: Record<string, (typeof roleOptions)[number]> = {
  actor: "Actor",
  voice: "Voice",
  director: "Director",
  writer: "Writer",
  producer: "Producer",
  cinematographer: "Cinematographer",
  composer: "Composer",
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function EditorField({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-stone-300">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClassName =
  "min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-orange-400/70";
const textareaClassName =
  "min-h-28 w-full resize-y border border-white/[0.12] bg-[#100e0d] px-3 py-2.5 text-sm leading-6 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-orange-400/70";

export function AdminPersonEditor({
  person,
}: {
  person: AdminPersonDetail | null;
}) {
  const router = useRouter();
  const showToast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submissionInProgress = useRef(false);
  const photoValidationInProgress = useRef(false);
  const photoUploadInProgress = useRef(false);
  const photoUploadOperation = useRef<{ file: File; key: string } | null>(null);
  const photoDeleteInProgress = useRef(false);
  const photoDeleteOperation = useRef<{ personId: number; key: string } | null>(
    null,
  );
  const idempotencyKey = useRef<string | null>(null);
  const submittedPayload = useRef<string | null>(null);
  const [name, setName] = useState(person?.fullName ?? "");
  const [selectedRoles, setSelectedRoles] = useState<(typeof roleOptions)[number][]>(
    person
      ? person.roles.flatMap((role) => (roleIds[role] ? [roleIds[role]] : []))
      : ["Actor"],
  );
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [personPhoto, setPersonPhoto] = useState(person?.photo ?? null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [isValidatingPhoto, setIsValidatingPhoto] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState<string | null>(null);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [photoDeleteConfirmOpen, setPhotoDeleteConfirmOpen] = useState(false);
  const [photoDeleteError, setPhotoDeleteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (
      photoValidationInProgress.current ||
      photoUploadInProgress.current ||
      photoDeleteInProgress.current
    ) {
      return;
    }

    photoValidationInProgress.current = true;
    photoUploadOperation.current = null;
    setSelectedPhoto(null);
    setPhotoPreview(null);
    setPhotoRemoved(!person);
    setPhotoUploadError(null);
    setIsValidatingPhoto(true);
    try {
      const validationError = await validateAdminPhotoFile(file);
      if (validationError) {
        showToast({
          title: "Photo selection failed",
          message: validationError,
          variant: "error",
        });
        return;
      }

      setSelectedPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
      setPhotoRemoved(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "The selected image could not be validated.";
      showToast({
        title: "Photo selection failed",
        message,
        variant: "error",
      });
    } finally {
      photoValidationInProgress.current = false;
      setIsValidatingPhoto(false);
    }
  }

  function clearPhotoSelection() {
    setSelectedPhoto(null);
    setPhotoPreview(null);
    setPhotoRemoved(!person);
    setPhotoUploadError(null);
    photoUploadOperation.current = null;
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function uploadPhoto() {
    if (
      photoUploadInProgress.current ||
      photoDeleteInProgress.current ||
      isValidatingPhoto ||
      isSubmitting
    ) {
      return;
    }
    if (!person || !Number.isSafeInteger(person.id) || person.id <= 0) {
      showToast({
        title: "Photo upload failed",
        message: "Save this person before uploading a photo.",
        variant: "error",
      });
      return;
    }
    if (!selectedPhoto) {
      showToast({
        title: "Photo upload failed",
        message: "Choose a JPG or PNG image first.",
        variant: "error",
      });
      return;
    }

    let operation = photoUploadOperation.current;
    if (!operation || operation.file !== selectedPhoto) {
      operation = { file: selectedPhoto, key: crypto.randomUUID() };
      photoUploadOperation.current = operation;
    }

    const formData = new FormData();
    formData.append("file", selectedPhoto, selectedPhoto.name);
    photoUploadInProgress.current = true;
    setIsUploadingPhoto(true);
    setPhotoUploadError(null);

    try {
      const response = await fetch(`/api/admin/people/${person.id}/photo`, {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "Idempotency-Key": operation.key,
        },
        body: formData,
      });

      let responseBody: unknown;
      try {
        responseBody = await response.json();
      } catch (error) {
        console.error("Person photo upload API returned invalid JSON:", error);
        throw new Error("The people service returned an unreadable response.");
      }

      if (!response.ok) {
        const body =
          typeof responseBody === "object" && responseBody !== null
            ? responseBody
            : null;
        const message =
          body && "message" in body && typeof body.message === "string"
            ? body.message
            : body &&
                "code" in body &&
                body.code === "IDEMPOTENCY_KEY_REUSED"
              ? "This upload key was already used for a different file. Select the image again to start a new upload."
              : response.status === 401 || response.status === 403
                ? "Your staff session is not authorized to upload this photo."
                : "We couldn't upload this photo. Please try again.";
        throw new Error(message);
      }

      if (
        !isAdminPersonDetail(responseBody) ||
        responseBody.id !== person.id
      ) {
        console.error("Person photo upload response did not match its contract.");
        throw new Error("The people service returned incomplete photo details.");
      }

      setPersonPhoto(responseBody.photo);
      setSelectedPhoto(null);
      setPhotoPreview(null);
      setPhotoRemoved(false);
      setPhotoUploadError(null);
      photoUploadOperation.current = null;
      showToast({
        title: "Photo uploaded",
        message: `${responseBody.fullName}'s photo was updated.`,
        variant: "success",
      });
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "We couldn't upload this photo. Please try again.";
      setPhotoUploadError(message);
      showToast({
        title: "Photo upload failed",
        message,
        variant: "error",
      });
    } finally {
      photoUploadInProgress.current = false;
      setIsUploadingPhoto(false);
    }
  }

  function requestDeletePhoto() {
    if (!person || !personPhoto || selectedPhoto || photoDeleteInProgress.current) {
      return;
    }
    photoDeleteOperation.current = null;
    setPhotoDeleteError(null);
    setPhotoDeleteConfirmOpen(true);
  }

  function closeDeletePhotoDialog() {
    if (photoDeleteInProgress.current) return;
    setPhotoDeleteConfirmOpen(false);
    setPhotoDeleteError(null);
    photoDeleteOperation.current = null;
  }

  async function deletePhoto() {
    if (
      !person ||
      !personPhoto ||
      selectedPhoto ||
      photoDeleteInProgress.current ||
      photoUploadInProgress.current ||
      isValidatingPhoto ||
      isSubmitting
    ) {
      return;
    }

    let operation = photoDeleteOperation.current;
    if (!operation || operation.personId !== person.id) {
      operation = { personId: person.id, key: crypto.randomUUID() };
      photoDeleteOperation.current = operation;
    }

    photoDeleteInProgress.current = true;
    setIsDeletingPhoto(true);
    setPhotoDeleteError(null);
    try {
      const response = await fetch(`/api/admin/people/${person.id}/photo`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "Idempotency-Key": operation.key,
        },
      });

      if (!response.ok) {
        let message = "We couldn't delete this photo. Please try again.";
        try {
          const responseBody: unknown = await response.json();
          if (
            typeof responseBody === "object" &&
            responseBody !== null &&
            "message" in responseBody &&
            typeof responseBody.message === "string"
          ) {
            message = responseBody.message;
          }
        } catch (error) {
          console.error("Person photo deletion API returned invalid error JSON:", error);
        }
        throw new Error(message);
      }

      setPersonPhoto(null);
      setSelectedPhoto(null);
      setPhotoPreview(null);
      setPhotoRemoved(false);
      setPhotoUploadError(null);
      photoUploadOperation.current = null;
      photoDeleteOperation.current = null;
      setPhotoDeleteConfirmOpen(false);
      showToast({
        title: "Photo deleted",
        message: `${person.fullName}'s photo was removed.`,
        variant: "success",
      });
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "We couldn't delete this photo. Please try again.";
      setPhotoDeleteError(message);
      showToast({
        title: "Photo deletion failed",
        message,
        variant: "error",
      });
    } finally {
      photoDeleteInProgress.current = false;
      setIsDeletingPhoto(false);
    }
  }

  function toggleRole(role: (typeof roleOptions)[number]) {
    setSelectedRoles((current) =>
      current.includes(role)
        ? current.filter((selectedRole) => selectedRole !== role)
        : [...current, role],
    );
  }

  async function submitPerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionInProgress.current) return;
    if (!selectedRoles.length) {
      setSubmitError("Select at least one role for this person.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const formText = (field: string) => {
      const value = formData.get(field);
      return typeof value === "string" ? value.trim() : "";
    };
    const optionalText = (field: string) => formText(field) || null;
    for (const [field, label] of [
      ["instagramUrl", "Instagram"],
      ["imdbUrl", "IMDb"],
      ["websiteUrl", "Website"],
    ]) {
      const value = formText(field);
      if (value && !isValidHttpUrl(value)) {
        setSubmitError(
          `${label} must be a complete URL, for example https://example.com.`,
        );
        return;
      }
    }

    const payload = {
      fullName: name.trim(),
      birthDate: optionalText("birthDate"),
      birthPlace: optionalText("birthPlace"),
      nationality: optionalText("nationality"),
      bio: optionalText("bio"),
      instagramUrl: optionalText("instagramUrl"),
      imdbUrl: optionalText("imdbUrl"),
      websiteUrl: optionalText("websiteUrl"),
      roles: selectedRoles.map((role) => role.toLowerCase()),
    };
    const serializedPayload = JSON.stringify(payload);
    if (submittedPayload.current !== serializedPayload) {
      idempotencyKey.current = crypto.randomUUID();
      submittedPayload.current = serializedPayload;
    }

    submissionInProgress.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch(
        person ? `/api/admin/people/${person.id}` : "/api/admin/people",
        {
          method: person ? "PATCH" : "POST",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
            "Idempotency-Key": idempotencyKey.current ?? crypto.randomUUID(),
          },
          body: serializedPayload,
        },
      );

      let responseBody: unknown;
      try {
        responseBody = await response.json();
      } catch (error) {
        console.error("Person mutation API returned invalid JSON:", error);
        throw new Error("The people service returned an unreadable response.");
      }

      if (!response.ok) {
        const message =
          typeof responseBody === "object" &&
          responseBody !== null &&
          "message" in responseBody &&
          typeof responseBody.message === "string"
            ? responseBody.message
            : `We couldn't ${person ? "update" : "create"} this person. Please try again.`;
        throw new Error(message);
      }

      if (person) {
        if (
          !isAdminPersonDetail(responseBody) ||
          responseBody.id !== person.id
        ) {
          console.error("Update person API response did not match its contract.");
          throw new Error(
            "The people service returned incomplete person details.",
          );
        }
        showToast({
          title: "Person updated",
          message: `${responseBody.fullName}'s details were saved.`,
          variant: "success",
        });
      } else {
        if (!isAdminPersonCreated(responseBody)) {
          console.error("Create person API response did not match its contract.");
          throw new Error(
            "The people service returned incomplete creation details.",
          );
        }
        showToast({
          title: "Person created",
          message: `${responseBody.fullName} was added to the directory.`,
          variant: "success",
        });
      }

      router.push("/admin/people");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : `We couldn't ${person ? "update" : "create"} this person. Please try again.`,
      );
    } finally {
      submissionInProgress.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-[1200px] space-y-5">
      <p
        role="status"
        className="border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-xs leading-5 text-amber-100/80"
      >
        {person
          ? "Profile changes, photo uploads, and photo deletions are saved to the service. Filmography changes are not available yet."
          : "Person details are saved to the service. Photo selection is preview-only until this person is saved."}
      </p>

      <div>
        <Link
          href="/admin/people"
          className="inline-flex min-h-8 items-center gap-1.5 text-xs text-stone-400 hover:text-white"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          People
        </Link>
        <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
          {person ? "Edit person" : "New person"}
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="flex flex-col items-center border border-white/[0.08] bg-[#151311] p-4">
          <div className="relative size-36 overflow-hidden rounded-full border border-white/[0.08] bg-[#25211e]">
            {photoPreview || (personPhoto && !photoRemoved) ? (
              <MediaImage
                src={photoPreview}
                image={photoRemoved ? null : personPhoto}
                alt={name ? `${name} portrait` : "Person portrait"}
                className="size-full rounded-full"
                decorative
              />
            ) : (
              <span className="font-admin-display flex size-full items-center justify-center bg-gradient-to-br from-sky-900/50 via-violet-950/40 to-orange-950/40 text-4xl font-bold text-stone-100">
                {name ? initials(name) : <UserRound aria-hidden="true" />}
              </span>
            )}
          </div>
          <p className="mt-4 text-center text-xs leading-5 text-stone-500">
            JPG or PNG, up to 10 MB and 40 megapixels.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            onChange={choosePhoto}
            aria-label="Choose a portrait photo"
            disabled={isValidatingPhoto || isUploadingPhoto || isSubmitting}
          />
          <div className="mt-3 grid w-full grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
                disabled={
                  isValidatingPhoto ||
                  isUploadingPhoto ||
                  isDeletingPhoto ||
                  isSubmitting
                }
              className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-white/[0.12] px-2 text-xs text-stone-200 hover:border-orange-400/50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ImagePlus aria-hidden="true" className="size-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={clearPhotoSelection}
              disabled={
                isValidatingPhoto ||
                isUploadingPhoto ||
                isDeletingPhoto ||
                (person ? !selectedPhoto : !photoPreview)
              }
              className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-white/[0.12] px-2 text-xs text-stone-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X aria-hidden="true" className="size-3.5" />
              {person ? "Clear" : "Remove"}
            </button>
          </div>
          {isValidatingPhoto && (
            <p role="status" className="mt-3 text-center text-xs text-stone-400">
              Checking image...
            </p>
          )}
          {person && selectedPhoto && (
            <button
              type="button"
              onClick={() => void uploadPhoto()}
              disabled={
                isValidatingPhoto ||
                isUploadingPhoto ||
                isDeletingPhoto ||
                isSubmitting
              }
              aria-busy={isUploadingPhoto}
              className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-2 border border-orange-400/50 px-3 text-xs font-medium text-orange-200 transition hover:bg-orange-400/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploadingPhoto ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-3.5 animate-spin"
                />
              ) : (
                <Upload aria-hidden="true" className="size-3.5" />
              )}
              {isUploadingPhoto
                ? "Uploading..."
                : photoUploadError
                  ? "Retry upload"
                  : "Upload photo"}
            </button>
          )}
          {photoUploadError && (
            <p role="alert" className="mt-2 text-xs leading-5 text-red-300">
              {photoUploadError}
            </p>
          )}
          {person && personPhoto && !selectedPhoto && (
            <button
              type="button"
              onClick={requestDeletePhoto}
              disabled={
                isValidatingPhoto ||
                isUploadingPhoto ||
                isDeletingPhoto ||
                isSubmitting
              }
              className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-2 border border-red-400/25 px-3 text-xs text-red-300 transition hover:border-red-400/50 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
              Delete saved photo
            </button>
          )}
        </aside>

        <form
          onSubmit={submitPerson}
          className="space-y-4 border border-white/[0.08] bg-[#151311] p-4 sm:p-5"
        >
          <EditorField label="Full name">
            <input
              required
              maxLength={120}
              name="fullName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClassName}
              placeholder="e.g. Hend Sabry"
            />
          </EditorField>

          <div className="grid gap-3 sm:grid-cols-3">
            <EditorField label="Date of birth">
              <input
                type="date"
                name="birthDate"
                className={inputClassName}
                defaultValue={person?.birthDate ?? ""}
              />
            </EditorField>
            <EditorField label="Place of birth">
              <input
                name="birthPlace"
                className={inputClassName}
                placeholder="City, Country"
                maxLength={120}
                defaultValue={person?.birthPlace ?? ""}
              />
            </EditorField>
            <EditorField label="Nationality">
              <input
                name="nationality"
                className={inputClassName}
                placeholder="e.g. Egyptian"
                maxLength={80}
                defaultValue={person?.nationality ?? ""}
              />
            </EditorField>
          </div>

          <fieldset>
            <legend className="mb-2 text-xs font-medium text-stone-300">
              Roles
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {roleOptions.map((role) => {
                const active = selectedRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleRole(role)}
                    className={`min-h-8 border px-3 text-xs transition ${
                      active
                        ? "border-orange-500/70 bg-orange-500/[0.08] text-orange-200"
                        : "border-white/[0.12] text-stone-300 hover:border-white/25"
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <EditorField label="Biography">
            <textarea
              name="bio"
              maxLength={400}
              className={textareaClassName}
              placeholder="A short biography"
              defaultValue={person?.bio ?? ""}
            />
            <span className="mt-1 block text-right text-[10px] text-stone-500">
              Max 400 characters
            </span>
          </EditorField>

          <div className="grid gap-3 md:grid-cols-3">
            <EditorField label="Instagram">
              <div className="flex min-h-10 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-3">
                <span aria-hidden="true" className="text-sm text-stone-500">
                  @
                </span>
                <input
                  type="url"
                  name="instagramUrl"
                  className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-600"
                  placeholder="Instagram profile URL"
                  defaultValue={person?.instagramUrl ?? ""}
                />
              </div>
            </EditorField>
            <EditorField label="IMDb page">
              <div className="flex min-h-10 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-3">
                <Link2 aria-hidden="true" className="size-3.5 text-stone-500" />
                <input
                  type="url"
                  name="imdbUrl"
                  className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-600"
                  placeholder="IMDb URL"
                  defaultValue={person?.imdbUrl ?? ""}
                />
              </div>
            </EditorField>
            <EditorField label="Website">
              <div className="flex min-h-10 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-3">
                <Link2 aria-hidden="true" className="size-3.5 text-stone-500" />
                <input
                  type="url"
                  name="websiteUrl"
                  className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-600"
                  placeholder="Website URL"
                  defaultValue={person?.websiteUrl ?? ""}
                />
              </div>
            </EditorField>
          </div>

          {submitError && (
            <p
              role="alert"
              className="flex items-start gap-2 border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-sm text-red-100"
            >
              <AlertCircle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              {submitError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.07] pt-4">
            <Link
              href="/admin/people"
              className="inline-flex min-h-10 items-center justify-center border border-white/[0.12] px-4 text-sm text-stone-300 hover:text-white"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-10 items-center justify-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              )}
              {isSubmitting
                ? person
                  ? "Updating..."
                  : "Creating..."
                : person
                  ? "Save changes"
                  : "Create person"}
            </button>
          </div>
        </form>
      </div>

      <section className="border border-white/[0.08] bg-[#151311] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-admin-display text-xl font-semibold uppercase tracking-wide text-stone-100">
            Filmography{" "}
            <span className="text-xs text-orange-400">
              {person?.credits.length ?? 0}
            </span>
          </h2>
          <button
            type="button"
            disabled
            title="Credits are managed by the backend and are not available in this preview."
            className="inline-flex min-h-9 cursor-not-allowed items-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-400 opacity-50"
          >
            <Plus aria-hidden="true" className="size-3.5" />
            Add credit
          </button>
        </div>
        {person?.credits.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {person.credits.map((credit) => (
              <li
                key={credit.id}
                className="min-h-14 border border-white/[0.08] px-3 py-2"
              >
                <span className="block text-sm text-stone-200">
                  {credit.movie.title}
                </span>
                <span className="mt-1 block text-[10px] text-stone-500">
                  {credit.role}
                  {credit.characterName ? ` · ${credit.characterName}` : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 flex min-h-20 items-center justify-center border border-dashed border-white/[0.08] px-4 text-center">
            <p className="text-xs text-stone-500">
              No filmography is available for this person.
            </p>
          </div>
        )}
      </section>
      <ConfirmationDialog
        open={photoDeleteConfirmOpen}
        onClose={closeDeletePhotoDialog}
        onConfirm={() => void deletePhoto()}
        title="Delete photo?"
        description="The saved photo will be permanently removed from this person."
        confirmLabel="Delete photo"
        cancelLabel="Cancel"
        intent="danger"
        pending={isDeletingPhoto}
      >
        {photoDeleteError && (
          <p role="alert" className="text-sm text-red-300">
            {photoDeleteError}
          </p>
        )}
      </ConfirmationDialog>
    </section>
  );
}

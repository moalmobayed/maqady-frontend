"use client";

import { AlertCircle, ArrowLeft, Link2, LoaderCircle } from "@/components/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useToast } from "@/components/ui/toast-provider";
import { useUploadAdminPersonPhoto } from "@/lib/admin/people/client-queries";
import { http } from "@/lib/http/client";
import {
  isAdminPersonCreated,
  isAdminPersonDetail,
  type AdminPersonDetail,
} from "@/lib/admin/people/types";
import { isValidHttpUrl } from "@/lib/admin/people/payload-validation";
import { AdminPersonFilmography } from "./admin-person-filmography";
import {
  AdminPersonPhotoPanel,
  type PendingPersonPhoto,
} from "./admin-person-photo-panel";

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
  const submissionInProgress = useRef(false);
  const idempotencyKey = useRef<string | null>(null);
  const submittedPayload = useRef<string | null>(null);
  const uploadPhoto = useUploadAdminPersonPhoto();
  const [name, setName] = useState(person?.fullName ?? "");
  const [selectedRoles, setSelectedRoles] = useState<(typeof roleOptions)[number][]>(
    person
      ? person.roles.flatMap((role) => (roleIds[role] ? [roleIds[role]] : []))
      : ["Actor"],
  );
  const [pendingPhoto, setPendingPhoto] = useState<PendingPersonPhoto | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (pendingPhoto) URL.revokeObjectURL(pendingPhoto.url);
    },
    [pendingPhoto],
  );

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
      const response = await http.request<unknown>({
        url: person ? `/api/admin/people/${person.id}` : "/api/admin/people",
        method: person ? "PATCH" : "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": idempotencyKey.current ?? crypto.randomUUID(),
        },
        data: serializedPayload,
        // Every status resolves; the checks below turn a refusal into its message.
        validateStatus: () => true,
      });

      const responseBody = response.data;
      if (typeof responseBody === "string") {
        console.error("Person mutation API returned invalid JSON.");
        throw new Error("The people service returned an unreadable response.");
      }

      if (response.status < 200 || response.status >= 300) {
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
        if (pendingPhoto) {
          try {
            await uploadPhoto.mutateAsync({
              personId: responseBody.id,
              file: pendingPhoto.file,
              idempotencyKey: crypto.randomUUID(),
            });
          } catch (error) {
            showToast({
              title: "Person created, photo not uploaded",
              message: `${responseBody.fullName} was added, but the photo upload failed: ${
                error instanceof Error ? error.message : "please try again"
              } You can upload it from their page.`,
              variant: "error",
            });
            router.push(
              `/admin/people/${encodeURIComponent(responseBody.slug)}`,
            );
            return;
          }
        }
        showToast({
          title: "Person created",
          message: `${responseBody.fullName} was added to the directory${
            pendingPhoto ? " with a photo" : ""
          }.`,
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
        <AdminPersonPhotoPanel
          person={person}
          name={name}
          disabled={isSubmitting}
          pendingPhoto={pendingPhoto}
          onPendingPhotoChange={setPendingPhoto}
        />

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
                  : uploadPhoto.isPending
                    ? "Uploading photo..."
                    : "Creating..."
                : person
                  ? "Save changes"
                  : "Create person"}
            </button>
          </div>
        </form>
      </div>

      <AdminPersonFilmography person={person} />
    </section>
  );
}

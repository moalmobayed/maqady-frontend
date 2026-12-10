"use client";

import { AlertCircle, Check, LoaderCircle, Plus, Search, X } from "@/components/ui/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  useAdminCreditMovieSearch,
  useReplaceAdminPersonCredits,
} from "@/lib/admin/people/client-queries";
import {
  ADMIN_CHARACTER_ROLES,
  ADMIN_CREDIT_CHARACTER_MAX_LENGTH,
  ADMIN_CREDIT_ROLES,
  ADMIN_PERSON_CREDITS_MAX,
  isAdminCreditRole,
  type AdminCreditMovieOption,
  type AdminCreditRole,
  type AdminPersonCredit,
  type AdminPersonCreditInput,
  type AdminPersonDetail,
} from "@/lib/admin/people/types";

const inputClassName =
  "min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-orange-400/70";

function roleLabel(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function movieYear(movie: AdminCreditMovieOption) {
  return movie.releaseDate?.slice(0, 4) ?? null;
}

/** The existing credits as `PersonCreditRequest` items, or null if one is unknown. */
function toCreditInputs(
  credits: AdminPersonCredit[],
): AdminPersonCreditInput[] | null {
  const inputs: AdminPersonCreditInput[] = [];
  for (const credit of credits) {
    if (!isAdminCreditRole(credit.role)) return null;
    inputs.push({
      movieId: credit.movie.id,
      role: credit.role,
      characterName: ADMIN_CHARACTER_ROLES.includes(credit.role)
        ? credit.characterName
        : null,
    });
  }
  return inputs;
}

function defaultRole(person: AdminPersonDetail): AdminCreditRole {
  return person.roles.find(isAdminCreditRole) ?? "actor";
}

export function AdminPersonFilmography({
  person,
}: {
  /** The saved person, or null on the "New person" page. */
  person: AdminPersonDetail | null;
}) {
  const router = useRouter();
  const showToast = useToast();
  const replaceCredits = useReplaceAdminPersonCredits();
  const lastOperation = useRef<{ payload: string; key: string } | null>(null);
  const [credits, setCredits] = useState(person?.credits ?? []);
  const [formOpen, setFormOpen] = useState(false);
  const [movieQuery, setMovieQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedMovie, setSelectedMovie] =
    useState<AdminCreditMovieOption | null>(null);
  const [role, setRole] = useState<AdminCreditRole>(
    person ? defaultRole(person) : "actor",
  );
  const [characterName, setCharacterName] = useState("");
  const [formError, setFormError] = useState("");
  const [removeTarget, setRemoveTarget] = useState<AdminPersonCredit | null>(
    null,
  );
  const [removeError, setRemoveError] = useState("");
  const movieSearch = useAdminCreditMovieSearch(
    formOpen && !selectedMovie ? debouncedQuery : "",
  );
  const takesCharacter = ADMIN_CHARACTER_ROLES.includes(role);
  const atLimit = credits.length >= ADMIN_PERSON_CREDITS_MAX;

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setDebouncedQuery(movieQuery.trim()),
      250,
    );
    return () => window.clearTimeout(timeoutId);
  }, [movieQuery]);

  function resetForm() {
    setMovieQuery("");
    setDebouncedQuery("");
    setSelectedMovie(null);
    setCharacterName("");
    setFormError("");
    if (person) setRole(defaultRole(person));
  }

  function openForm() {
    resetForm();
    setFormOpen(true);
  }

  function closeForm() {
    if (replaceCredits.isPending) return;
    resetForm();
    setFormOpen(false);
  }

  /** Sends the whole list; reuses the key when retrying the same list. */
  async function saveCredits(next: AdminPersonCreditInput[]) {
    if (!person) throw new Error("Save this person before adding credits.");
    const payload = JSON.stringify(next);
    if (lastOperation.current?.payload !== payload) {
      lastOperation.current = { payload, key: crypto.randomUUID() };
    }
    const updated = await replaceCredits.mutateAsync({
      personId: person.id,
      credits: next,
      idempotencyKey: lastOperation.current.key,
    });
    lastOperation.current = null;
    setCredits(updated.credits);
    router.refresh();
    return updated;
  }

  async function addCredit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!person || replaceCredits.isPending) return;
    if (!selectedMovie) {
      setFormError("Choose a movie for this credit.");
      return;
    }
    if (
      credits.some(
        (credit) =>
          credit.movie.id === selectedMovie.id && credit.role === role,
      )
    ) {
      setFormError(
        `${person.fullName} is already credited as ${roleLabel(role)} on ${selectedMovie.title}.`,
      );
      return;
    }
    const existing = toCreditInputs(credits);
    if (!existing) {
      setFormError(
        "This filmography has a credit with an unknown role. Reload the page and try again.",
      );
      return;
    }

    setFormError("");
    try {
      await saveCredits([
        ...existing,
        {
          movieId: selectedMovie.id,
          role,
          characterName: takesCharacter ? characterName.trim() || null : null,
        },
      ]);
      showToast({
        title: "Credit added",
        message: `${roleLabel(role)} on ${selectedMovie.title} was added.`,
        variant: "success",
      });
      resetForm();
      setFormOpen(false);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "We couldn't add this credit. Please try again.",
      );
    }
  }

  async function removeCredit() {
    if (!person || !removeTarget || replaceCredits.isPending) return;
    const remaining = toCreditInputs(
      credits.filter((credit) => credit.id !== removeTarget.id),
    );
    if (!remaining) {
      setRemoveError(
        "This filmography has a credit with an unknown role. Reload the page and try again.",
      );
      return;
    }

    setRemoveError("");
    try {
      await saveCredits(remaining);
      showToast({
        title: "Credit removed",
        message: `${roleLabel(removeTarget.role)} on ${removeTarget.movie.title} was removed.`,
        variant: "success",
      });
      setRemoveTarget(null);
    } catch (error) {
      setRemoveError(
        error instanceof Error
          ? error.message
          : "We couldn't remove this credit. Please try again.",
      );
    }
  }

  const searchResults = movieSearch.data ?? [];

  return (
    <section className="border border-white/[0.08] bg-[#151311] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-admin-display text-xl font-semibold uppercase tracking-wide text-stone-100">
          Filmography{" "}
          <span className="text-xs text-orange-400">{credits.length}</span>
        </h2>
        <button
          type="button"
          onClick={formOpen ? closeForm : openForm}
          disabled={!person || atLimit || replaceCredits.isPending}
          aria-expanded={formOpen}
          title={
            !person
              ? "Create this person before adding credits."
              : atLimit
                ? `A person can have at most ${ADMIN_PERSON_CREDITS_MAX} credits.`
                : undefined
          }
          className="inline-flex min-h-9 items-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-200 transition hover:border-orange-400/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {formOpen ? (
            <X aria-hidden="true" className="size-3.5" />
          ) : (
            <Plus aria-hidden="true" className="size-3.5" />
          )}
          {formOpen ? "Cancel" : "Add credit"}
        </button>
      </div>

      {!person && (
        <p className="mt-2 text-xs text-stone-500">
          Create this person first, then add their credits here.
        </p>
      )}

      {person && formOpen && (
        <form
          onSubmit={(event) => void addCredit(event)}
          aria-label="Add credit"
          className="mt-4 space-y-3 border border-orange-400/20 bg-[#100e0d]/60 p-3 sm:p-4"
        >
          <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.5fr)]">
            <div className="min-w-0">
              <span
                id="credit-movie-label"
                className="mb-1.5 block text-xs font-medium text-stone-300"
              >
                Movie
              </span>
              {selectedMovie ? (
                <div className="flex min-h-10 items-center justify-between gap-2 border border-orange-500/50 bg-orange-500/[0.06] px-3">
                  <span className="min-w-0 truncate text-sm text-orange-100">
                    {selectedMovie.title}
                    {movieYear(selectedMovie) && (
                      <span className="text-stone-400">
                        {" "}
                        · {movieYear(selectedMovie)}
                      </span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMovie(null);
                      setFormError("");
                    }}
                    disabled={replaceCredits.isPending}
                    className="shrink-0 text-xs text-stone-400 hover:text-white disabled:opacity-50"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex min-h-10 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-3 focus-within:border-orange-400/70">
                    <Search
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-stone-500"
                    />
                    <input
                      type="search"
                      value={movieQuery}
                      onChange={(event) => setMovieQuery(event.target.value)}
                      aria-labelledby="credit-movie-label"
                      maxLength={100}
                      autoFocus
                      placeholder="Search movies by title"
                      className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-600"
                    />
                    {movieSearch.isFetching && (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-3.5 shrink-0 animate-spin text-stone-400"
                      />
                    )}
                  </div>
                  {debouncedQuery.length >= 2 ? (
                    movieSearch.isError ? (
                      <p role="alert" className="mt-1.5 text-xs text-red-300">
                        {movieSearch.error.message}
                      </p>
                    ) : movieSearch.isSuccess && searchResults.length === 0 ? (
                      <p className="mt-1.5 text-xs text-stone-500">
                        No movies match “{debouncedQuery}”.
                      </p>
                    ) : searchResults.length > 0 ? (
                      <ul
                        aria-label="Matching movies"
                        className="mt-1.5 max-h-56 overflow-y-auto border border-white/[0.08] bg-[#100e0d]"
                      >
                        {searchResults.map((movie) => (
                          <li key={movie.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMovie(movie);
                                setFormError("");
                              }}
                              className="flex min-h-9 w-full items-center justify-between gap-3 border-b border-white/[0.05] px-3 py-1.5 text-left text-sm text-stone-200 last:border-b-0 hover:bg-orange-500/[0.08] hover:text-white"
                            >
                              <span className="min-w-0 truncate">
                                {movie.title}
                              </span>
                              <span className="shrink-0 text-[10px] text-stone-500">
                                {[movieYear(movie), movie.status.replace(/_/g, " ")]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null
                  ) : (
                    <p className="mt-1.5 text-[10px] text-stone-500">
                      Type at least 2 characters.
                    </p>
                  )}
                </>
              )}
            </div>

            <label className="block min-w-0">
              <span className="mb-1.5 block text-xs font-medium text-stone-300">
                Role
              </span>
              <select
                value={role}
                onChange={(event) => {
                  if (isAdminCreditRole(event.target.value)) {
                    setRole(event.target.value);
                  }
                }}
                className={inputClassName}
              >
                {ADMIN_CREDIT_ROLES.map((option) => (
                  <option key={option} value={option}>
                    {roleLabel(option)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block min-w-0">
              <span className="mb-1.5 block text-xs font-medium text-stone-300">
                Character name{" "}
                <span className="font-normal text-stone-500">
                  {takesCharacter ? "(optional)" : "(actor or voice only)"}
                </span>
              </span>
              <input
                value={takesCharacter ? characterName : ""}
                onChange={(event) => setCharacterName(event.target.value)}
                disabled={!takesCharacter}
                maxLength={ADMIN_CREDIT_CHARACTER_MAX_LENGTH}
                placeholder={takesCharacter ? "e.g. Youssef" : "Not used for this role"}
                className={`${inputClassName} disabled:cursor-not-allowed disabled:opacity-50`}
              />
            </label>
          </div>

          {formError && (
            <p
              role="alert"
              className="flex items-start gap-2 border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-sm text-red-100"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {formError}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={closeForm}
              disabled={replaceCredits.isPending}
              className="inline-flex min-h-9 items-center justify-center border border-white/[0.12] px-3 text-xs text-stone-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedMovie || replaceCredits.isPending}
              className="inline-flex min-h-9 items-center justify-center gap-2 bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {replaceCredits.isPending ? (
                <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
              ) : (
                <Check aria-hidden="true" className="size-3.5" />
              )}
              {replaceCredits.isPending ? "Saving..." : "Save credit"}
            </button>
          </div>
        </form>
      )}

      {credits.length ? (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {credits.map((credit) => (
            <li
              key={credit.id}
              className="flex min-h-14 items-start justify-between gap-2 border border-white/[0.08] px-3 py-2"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm text-stone-200">
                  {credit.movie.title}
                </span>
                <span className="mt-1 block text-[10px] text-stone-500">
                  {roleLabel(credit.role)}
                  {credit.characterName ? ` · ${credit.characterName}` : ""}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setRemoveError("");
                  setRemoveTarget(credit);
                }}
                disabled={replaceCredits.isPending}
                aria-label={`Remove ${roleLabel(credit.role)} credit on ${credit.movie.title}`}
                title="Remove credit"
                className="inline-flex size-7 shrink-0 items-center justify-center border border-transparent text-stone-500 transition hover:border-red-400/40 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex min-h-20 items-center justify-center border border-dashed border-white/[0.08] px-4 text-center">
          <p className="text-xs text-stone-500">
            {person
              ? "No credits yet. Use Add credit to link this person to a movie."
              : "No credits yet."}
          </p>
        </div>
      )}

      <ConfirmationDialog
        open={removeTarget !== null}
        onClose={() => {
          if (!replaceCredits.isPending) setRemoveTarget(null);
        }}
        onConfirm={() => void removeCredit()}
        title="Remove credit?"
        description={
          removeTarget
            ? `${person?.fullName ?? "This person"} will no longer be credited as ${roleLabel(removeTarget.role)} on ${removeTarget.movie.title}.`
            : ""
        }
        confirmLabel="Remove credit"
        cancelLabel="Cancel"
        intent="danger"
        pending={replaceCredits.isPending}
      >
        {removeError && (
          <p role="alert" className="text-sm text-red-300">
            {removeError}
          </p>
        )}
      </ConfirmationDialog>
    </section>
  );
}

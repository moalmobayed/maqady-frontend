"use client";

import {
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRoundPen,
} from "@/components/ui/icons";
import Link from "next/link";
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { MediaImage } from "@/components/home/media-image";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  isAdminPeoplePage,
  type AdminPeoplePage,
  type AdminPerson,
  type AdminPeopleRoleCounts,
} from "@/lib/admin/people/types";

const filters = [
  { id: "all", label: "All" },
  { id: "actor", label: "Actors" },
  { id: "director", label: "Directors" },
  { id: "writer", label: "Writers" },
  { id: "crew", label: "Crew" },
] as const;

type PeopleFilter = (typeof filters)[number]["id"];

type DirectorySearch = {
  query: string;
  results: AdminPerson[];
  isComplete: boolean;
  error: string | null;
};

async function fetchPeoplePage(
  cursor: string | null,
  signal?: AbortSignal,
): Promise<AdminPeoplePage> {
  const searchParams = new URLSearchParams();
  if (cursor) searchParams.set("cursor", cursor);

  const response = await fetch(
    `/api/admin/people${searchParams.size ? `?${searchParams}` : ""}`,
    {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal,
    },
  );

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("Admin people page returned invalid JSON:", error);
    throw new Error("The people service returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : "We couldn't load people. Please try again.";
    throw new Error(message);
  }

  if (!isAdminPeoplePage(payload)) {
    console.error("Admin people page response did not match its contract.");
    throw new Error("The people service returned incomplete information.");
  }

  return payload;
}

function roleLabel(role: string) {
  return role
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function matchesFilter(person: AdminPerson, filter: PeopleFilter) {
  if (filter === "all") return true;
  if (filter === "crew") return person.roles.some((role) => role !== "actor");
  return person.roles.includes(filter);
}

export function AdminPeopleDirectory({
  people: initialPeople,
  total: initialTotal,
  nextCursor: initialNextCursor,
  roleCounts,
  roleCountsError,
  error,
}: {
  people: AdminPerson[];
  total: number;
  nextCursor: string | null;
  roleCounts: AdminPeopleRoleCounts | null;
  roleCountsError: string | null;
  error: string | null;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [people, setPeople] = useState(initialPeople);
  const [total, setTotal] = useState(initialTotal);
  const [nextCursor, setNextCursor] = useState(initialNextCursor);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [activeFilter, setActiveFilter] = useState<PeopleFilter>("all");
  const [directorySearch, setDirectorySearch] =
    useState<DirectorySearch | null>(null);
  const [personToDelete, setPersonToDelete] = useState<AdminPerson | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestInProgress = useRef(false);
  const deleteSubmissionInProgress = useRef(false);
  const requestedCursors = useRef(new Set<string>());
  const deleteIdempotencyKey = useRef<{
    personId: number;
    key: string;
  } | null>(null);
  const normalizedQuery = deferredQuery.trim().toLocaleLowerCase();
  const activeSearch =
    normalizedQuery && directorySearch?.query === normalizedQuery
      ? directorySearch
      : null;
  const isSearchPending =
    deferredQuery !== query ||
    (Boolean(normalizedQuery) &&
      (!activeSearch || !activeSearch.isComplete));
  const searchError = activeSearch?.error ?? null;
  const filteredPeople = useMemo(
    () => {
      const candidates =
        normalizedQuery && activeSearch ? activeSearch.results : people;
      return candidates.filter(
        (person) =>
          matchesFilter(person, activeFilter) &&
          person.fullName.toLocaleLowerCase().includes(normalizedQuery),
      );
    },
    [activeFilter, activeSearch, normalizedQuery, people],
  );

  async function loadMore() {
    const cursor = nextCursor;
    if (!cursor || requestInProgress.current) return;

    requestInProgress.current = true;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const payload = await fetchPeoplePage(cursor);

      if (
        payload.nextCursor &&
        (payload.nextCursor === cursor ||
          requestedCursors.current.has(payload.nextCursor))
      ) {
        console.error("Admin people pagination returned a repeated cursor.");
        throw new Error("The people service returned an invalid page sequence.");
      }

      requestedCursors.current.add(cursor);
      setPeople((current) => {
        const loadedIds = new Set(current.map((person) => person.id));
        return [
          ...current,
          ...payload.items.filter((person) => !loadedIds.has(person.id)),
        ];
      });
      setTotal(payload.total);
      setNextCursor(payload.nextCursor);
    } catch (error) {
      setLoadMoreError(
        error instanceof Error
          ? error.message
          : "We couldn't load more people. Please try again.",
      );
    } finally {
      requestInProgress.current = false;
      setIsLoadingMore(false);
    }
  }

  function requestDelete(person: AdminPerson) {
    setPersonToDelete(person);
    setDeleteError(null);
    deleteIdempotencyKey.current = null;
  }

  function closeDeleteDialog() {
    if (isDeleting) return;
    setPersonToDelete(null);
    setDeleteError(null);
    deleteIdempotencyKey.current = null;
  }

  async function confirmDelete() {
    const person = personToDelete;
    if (!person || isDeleting || deleteSubmissionInProgress.current) return;

    if (deleteIdempotencyKey.current?.personId !== person.id) {
      deleteIdempotencyKey.current = {
        personId: person.id,
        key: crypto.randomUUID(),
      };
    }

    deleteSubmissionInProgress.current = true;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/admin/people/${person.id}`, {
        method: "DELETE",
        headers: {
          accept: "application/json",
          "Idempotency-Key": deleteIdempotencyKey.current.key,
        },
      });

      if (!response.ok) {
        let message = "We couldn't delete this person. Please try again.";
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
          console.error("Delete person API returned invalid error JSON:", error);
        }
        throw new Error(message);
      }

      setPeople((current) => current.filter((item) => item.id !== person.id));
      setTotal((current) => Math.max(0, current - 1));
      setDirectorySearch((current) =>
        current
          ? {
              ...current,
              results: current.results.filter((item) => item.id !== person.id),
            }
          : current,
      );
      setPersonToDelete(null);
      deleteIdempotencyKey.current = null;
      showToast({
        title: "Person deleted",
        message: `${person.fullName} was permanently deleted.`,
        variant: "success",
      });
      router.refresh();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "We couldn't delete this person. Please try again.",
      );
    } finally {
      deleteSubmissionInProgress.current = false;
      setIsDeleting(false);
    }
  }

  useEffect(() => {
    const searchTerm = deferredQuery.trim().toLocaleLowerCase();
    if (!searchTerm) return;

    const controller = new AbortController();
    const initialMatches = people.filter((person) =>
      person.fullName.toLocaleLowerCase().includes(searchTerm),
    );
    const matchedIds = new Set(initialMatches.map((person) => person.id));

    const timeoutId = window.setTimeout(() => {
      setDirectorySearch({
        query: searchTerm,
        results: initialMatches,
        isComplete: false,
        error: null,
      });

      void (async () => {
        const searchedCursors = new Set<string>();
        let cursor = nextCursor;

        try {
          while (cursor) {
            if (searchedCursors.has(cursor)) {
              throw new Error(
                "The people service returned an invalid page sequence.",
              );
            }
            searchedCursors.add(cursor);

            const page = await fetchPeoplePage(cursor, controller.signal);
            if (controller.signal.aborted) return;

            const matches = page.items.filter(
              (person) =>
                !matchedIds.has(person.id) &&
                person.fullName.toLocaleLowerCase().includes(searchTerm),
            );
            for (const person of matches) matchedIds.add(person.id);
            if (matches.length > 0) {
              setDirectorySearch((current) =>
                current?.query === searchTerm
                  ? { ...current, results: [...current.results, ...matches] }
                  : current,
              );
            }

            if (
              page.nextCursor &&
              (page.nextCursor === cursor ||
                searchedCursors.has(page.nextCursor) ||
                requestedCursors.current.has(page.nextCursor))
            ) {
              throw new Error(
                "The people service returned an invalid page sequence.",
              );
            }
            cursor = page.nextCursor;
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            console.error("Admin people search failed:", error);
            setDirectorySearch((current) =>
              current?.query === searchTerm
                ? {
                    ...current,
                    isComplete: true,
                    error:
                      error instanceof Error
                        ? error.message
                        : "We couldn't search all people. Please try again.",
                  }
                : current,
            );
          }
        } finally {
          if (!controller.signal.aborted) {
            setDirectorySearch((current) =>
              current?.query === searchTerm
                ? { ...current, isComplete: true }
                : current,
            );
          }
        }
      })();
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [deferredQuery, nextCursor, people]);

  return (
    <section className="mx-auto w-full max-w-[1600px] space-y-5">
      <p
        role="status"
        className="border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-xs leading-5 text-amber-100/80"
      >
        Person creation, editing, and deletion use the staff-authenticated
        people service.
      </p>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-orange-300">
            Catalog · Actors &amp; crew
          </p>
          <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
            People
          </h1>
          {!error && (
            <>
              <p className="mt-2 text-sm text-stone-400">
                Showing {people.length} of {total} people
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Role totals and name search cover the full directory; role
                filters apply to the displayed results.
              </p>
            </>
          )}
        </div>
        <Link
          href="/admin/people/new"
          className="inline-flex min-h-10 items-center justify-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-accent"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add person
        </Link>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label
          aria-busy={isSearchPending}
          className="flex h-10 min-w-0 flex-1 items-center gap-2.5 border border-white/[0.1] bg-[#151311] px-3 text-stone-400 focus-within:border-orange-500/60 lg:max-w-md"
        >
          <Search aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only">Search all people by name</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search all people"
            className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
          />
          {isSearchPending && (
            <>
              <LoaderCircle
                aria-hidden="true"
                className="size-4 shrink-0 animate-spin"
              />
              <span role="status" className="sr-only">
                Updating search results
              </span>
            </>
          )}
        </label>
        <div
          className="flex min-w-0 overflow-x-auto border border-white/[0.2]"
          role="group"
          aria-label="Filter people by role"
        >
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setActiveFilter(filter.id)}
              aria-pressed={activeFilter === filter.id}
              className={`min-h-11 shrink-0 border-0 px-4 text-xs font-semibold transition ${
                activeFilter === filter.id
                  ? "bg-[#f4f0e9] text-[#171411]"
                  : "bg-transparent text-stone-100 hover:bg-white/[0.06]"
              }`}
            >
              {filter.label}
              <span
                className={`ml-1 text-[10px] ${
                  activeFilter === filter.id
                    ? "text-stone-600"
                    : "text-stone-400"
                }`}
              >
                {filter.id === "all"
                  ? roleCounts?.all ?? total
                  : roleCounts?.[filter.id] ?? "—"}
              </span>
            </button>
          ))}
        </div>
      </div>

      {searchError && (
        <p role="alert" className="text-sm text-red-300">
          {searchError}
        </p>
      )}

      {roleCountsError && (
        <p
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-xs text-red-100"
        >
          <span>{roleCountsError}</span>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="inline-flex min-h-8 items-center gap-1.5 border border-red-300/30 px-2.5 hover:bg-red-400/10"
          >
            <RefreshCw aria-hidden="true" className="size-3" />
            Retry counts
          </button>
        </p>
      )}

      {error ? (
        <div
          role="alert"
          className="border border-red-400/20 bg-red-500/[0.06] p-5 text-sm text-red-100"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="mt-3 inline-flex min-h-9 items-center gap-2 border border-red-300/30 px-3 text-xs font-medium hover:bg-red-400/10"
          >
            <RefreshCw aria-hidden="true" className="size-3.5" />
            Try again
          </button>
        </div>
      ) : filteredPeople.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {filteredPeople.map((person) => (
            <article
              key={person.id}
              className="flex min-w-0 flex-col items-center border border-white/[0.08] bg-[#151311] p-3 text-center sm:p-4"
            >
              <Link
                href={`/admin/people/${encodeURIComponent(person.slug)}`}
                aria-label={`View ${person.fullName} details`}
                className="relative mb-3 size-[72px] shrink-0 overflow-hidden rounded-full border border-white/[0.08] bg-[#25211e] transition hover:border-orange-400/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
              >
                {person.photo ? (
                  <MediaImage
                    image={person.photo}
                    alt={`${person.fullName} portrait`}
                    className="size-full rounded-full"
                    preferredVariant="small"
                    decorative
                  />
                ) : (
                  <span className="font-admin-display flex size-full items-center justify-center bg-gradient-to-br from-sky-900/50 via-violet-950/40 to-orange-950/40 text-xl font-bold text-stone-100">
                    {initials(person.fullName)}
                  </span>
                )}
              </Link>
              <h2 className="w-full truncate text-sm font-semibold text-stone-100">
                <Link
                  href={`/admin/people/${encodeURIComponent(person.slug)}`}
                  className="hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
                >
                  {person.fullName}
                </Link>
              </h2>
              <div className="mt-2 flex min-h-6 w-full flex-wrap content-center items-center justify-center gap-1">
                {person.roles.length > 0 ? (
                  person.roles.map((role) => (
                    <span
                      key={role}
                      className="inline-flex h-5 items-center justify-center border border-white/[0.1] px-1.5 text-center text-[10px] leading-none text-stone-300"
                    >
                      {roleLabel(role)}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] text-stone-500">No roles</span>
                )}
              </div>
              <p className="mt-2 text-[10px] text-stone-500">
                {person.birthPlace ? `${person.birthPlace} · ` : ""}
                {person.creditCount}{" "}
                {person.creditCount === 1 ? "credit" : "credits"}
              </p>
              {person.knownFor.length > 0 && (
                <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-stone-500">
                  {person.knownFor.map((movie) => movie.title).join(" · ")}
                </p>
              )}
              <div className="mt-auto grid w-full grid-cols-[1fr_auto] gap-1.5 pt-4">
                <Link
                  href={`/admin/people/${encodeURIComponent(person.slug)}`}
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-white/[0.12] px-2 text-xs text-stone-200 hover:border-orange-400/50 hover:text-white"
                >
                  <UserRoundPen aria-hidden="true" className="size-3.5" />
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => requestDelete(person)}
                  disabled={isDeleting}
                  title={`Permanently delete ${person.fullName}`}
                  aria-label={`Delete ${person.fullName}`}
                  className="inline-flex size-9 items-center justify-center border border-red-400/30 text-red-300 transition hover:border-red-400/70 hover:bg-red-400/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="border border-white/[0.08] bg-[#151311] px-5 py-12 text-center">
          {isSearchPending ? (
            <p
              role="status"
              className="flex items-center justify-center gap-2 text-sm text-stone-300"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin"
              />
              Searching all people...
            </p>
          ) : (
            <>
              <p className="text-sm font-medium text-stone-200">
                {searchError && normalizedQuery
                  ? "The full directory search couldn't be completed."
                  : total === 0
                    ? "No people are available yet."
                    : normalizedQuery
                      ? "No people match this name or role."
                      : "No loaded people match this role."}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Try another name or role filter.
              </p>
            </>
          )}
        </div>
      )}

      {nextCursor && !normalizedQuery && (
        <div className="space-y-3 text-center">
          {loadMoreError && (
            <p role="alert" className="text-sm text-red-300">
              {loadMoreError}
            </p>
          )}
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={isLoadingMore}
            aria-busy={isLoadingMore}
            className="inline-flex min-h-10 items-center justify-center gap-2 border border-white/[0.14] px-5 text-sm font-medium text-stone-200 hover:border-orange-400/50 hover:text-white disabled:opacity-60"
          >
            {isLoadingMore ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Loading...
              </>
            ) : loadMoreError ? (
              <>
                <RefreshCw aria-hidden="true" className="size-3.5" />
                Retry
              </>
            ) : (
              <>
                <Plus aria-hidden="true" className="size-4" />
                Load more
              </>
            )}
          </button>
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(personToDelete)}
        onClose={closeDeleteDialog}
        onConfirm={() => void confirmDelete()}
        title="Delete person?"
        description={
          personToDelete
            ? `This will permanently delete ${personToDelete.fullName}. This action cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete person"
        cancelLabel="Cancel"
        intent="danger"
        pending={isDeleting}
      >
        {deleteError && (
          <p
            role="alert"
            className="border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-sm text-red-100"
          >
            {deleteError}
          </p>
        )}
      </ConfirmationDialog>
    </section>
  );
}

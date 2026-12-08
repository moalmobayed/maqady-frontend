"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import type { Genre, MovieStatus } from "@/lib/home/types";
import {
  type MovieCatalogPage,
  type MoviePerson,
  type MovieShowDate,
} from "@/lib/movies/types";
import { useMovieCatalogInfinite } from "@/lib/movies/queries";
import { MoviesContent } from "./movies-content";
import { listingHref, type MovieQueryState } from "./movies-utils";

const EMPTY_CATALOG_PAGES: MovieCatalogPage[] = [];

type MoviesPageProps = {
  status: MovieStatus;
  query: string;
  genres: Genre[];
  people: MoviePerson[];
  peopleError: string | null;
  selectedGenres: string[];
  selectedShowDate: MovieShowDate;
  selectedCastId: number | null;
  catalog: MovieCatalogPage | null;
  error: string | null;
};

export function MoviesPage({
  status,
  query,
  genres,
  people,
  peopleError,
  selectedGenres,
  selectedShowDate,
  selectedCastId,
  catalog,
  error,
}: MoviesPageProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchValue, setSearchValue] = useState(query);
  const searchValueRef = useRef(searchValue);
  const previousQueryRef = useRef(query);

  useEffect(() => {
    searchValueRef.current = searchValue;
  }, [searchValue]);

  useEffect(() => {
    const previousQuery = previousQueryRef.current;
    previousQueryRef.current = query;

    const currentSearch = searchValueRef.current.trim();
    if (currentSearch === previousQuery || currentSearch === query) {
      setSearchValue(query);
    }
  }, [query]);

  const currentState: MovieQueryState = {
    status,
    query,
    genres: selectedGenres,
    showDate: selectedShowDate,
    castId: selectedCastId,
  };

  useEffect(() => {
    const normalizedQuery = searchValue.trim();
    if (normalizedQuery === query) return;

    const timeoutId = window.setTimeout(() => {
      startTransition(() => {
        router.replace(
          listingHref({
            status,
            query: normalizedQuery,
            genres: selectedGenres,
            showDate: selectedShowDate,
            castId: selectedCastId,
          }, people),
        );
      });
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [
    searchValue,
    query,
    status,
    selectedGenres,
    selectedShowDate,
    selectedCastId,
    people,
    router,
    startTransition,
  ]);

  const catalogQuery = useMovieCatalogInfinite(
    {
      status,
      query,
      genres: selectedGenres,
      showDate: selectedShowDate,
      castId: selectedCastId,
    },
    catalog,
  );
  const pages = catalogQuery.data?.pages ?? EMPTY_CATALOG_PAGES;
  const items = useMemo(() => {
    const seenIds = new Set<number>();
    return pages.flatMap((page) => page.items).filter((movie) => {
      if (seenIds.has(movie.id)) return false;
      seenIds.add(movie.id);
      return true;
    });
  }, [pages]);
  const nextCursor =
    pages.length > 0 ? pages[pages.length - 1].nextCursor : null;
  const hasMore = Boolean(nextCursor);
  const hasAppliedCriteria =
    Boolean(query) ||
    selectedGenres.length > 0 ||
    selectedShowDate !== "any" ||
    selectedCastId !== null;
  function navigate(next: Partial<MovieQueryState>) {
    startTransition(() => {
      router.push(listingHref({ ...currentState, ...next }, people));
    });
  }

  function clearAllFilters() {
    setSearchValue("");
    navigate({
      query: "",
      genres: [],
      showDate: "any",
      castId: null,
    });
  }

  function clearQuery() {
    setSearchValue("");
    navigate({ query: "" });
  }

  function clearSearchAndFilters() {
    setSearchValue("");
    navigate({
      query: "",
      genres: [],
    });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedQuery = searchValue.trim();
    if (normalizedQuery === query) return;

    startTransition(() => {
      router.replace(
        listingHref({ ...currentState, query: normalizedQuery }, people),
      );
    });
  }

  async function loadMore() {
    if (!nextCursor || catalogQuery.isFetchingNextPage) return;
    await catalogQuery.fetchNextPage();
  }

  return (
    <MoviesContent
      status={status}
      query={query}
      genres={genres}
      people={people}
      peopleError={peopleError}
      selectedGenres={selectedGenres}
      selectedShowDate={selectedShowDate}
      selectedCastId={selectedCastId}
      catalog={catalog}
      error={error}
      searchValue={searchValue}
      items={items}
      hasMore={hasMore}
      hasAppliedCriteria={hasAppliedCriteria}
      loadingMore={catalogQuery.isFetchingNextPage}
      filterPending={isPending}
      loadMoreError={
        catalogQuery.isFetchNextPageError && catalogQuery.error instanceof Error
          ? catalogQuery.error.message
          : null
      }
      onSearchValueChange={setSearchValue}
      onSubmitSearch={submitSearch}
      onNavigate={navigate}
      onClearAllFilters={clearAllFilters}
      onClearQuery={clearQuery}
      onClearSearchAndFilters={clearSearchAndFilters}
      onLoadMore={loadMore}
      onRetry={() => router.refresh()}
    />
  );
}

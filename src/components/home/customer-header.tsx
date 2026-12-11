"use client";

import {
  ArrowRight,
  LayoutDashboard,
  LoaderCircle,
  Search,
  UserRound,
  X,
} from "@/components/ui/icons";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SignInLink } from "@/components/auth/sign-in-link";
import { isPublicAdminPage } from "@/lib/auth/public-admin-pages";
import type { Movie } from "@/lib/home/types";
import { http } from "@/lib/http/client";
import { isMovieCatalogPage } from "@/lib/movies/types";
import { MediaImage } from "./media-image";
import { MotionReveal } from "./motion-reveal";
import { movieHref } from "@/lib/slugs";

const navigation = [
  { href: "/movies", label: "Movies" },
  { href: "/theaters", label: "Theaters" },
  { href: "/movies?status=coming_soon", label: "Coming Soon" },
];

type MovieSuggestionState =
  | { query: ""; status: "idle"; items: Movie[] }
  | { query: string; status: "loading"; items: Movie[] }
  | { query: string; status: "success"; items: Movie[] }
  | { query: string; status: "error"; items: Movie[]; error: string };

function NavigationLinks({
  activeHref,
  onNavigate,
}: {
  activeHref: string | null;
  onNavigate: () => void;
}) {
  return navigation.map((item) => {
    const active = item.href === activeHref;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={`relative inline-flex rounded-none px-3 py-2 text-xs font-semibold uppercase tracking-wider transition after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:bg-primary after:transition-transform md:px-0 md:after:inset-x-0 ${
          active
            ? "text-white after:scale-x-100"
            : "text-white/75 after:scale-x-0 after:origin-left hover:text-white hover:after:scale-x-100"
        }`}
      >
        {item.label}
      </Link>
    );
  });
}

function CurrentNavigationLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: () => void;
}) {
  const searchParams = useSearchParams();
  const activeHref =
    pathname === "/movies" || pathname.startsWith("/movies/")
      ? pathname === "/movies" &&
        searchParams.get("status") === "coming_soon"
        ? "/movies?status=coming_soon"
        : "/movies"
      : pathname === "/theaters" || pathname.startsWith("/theaters/")
        ? "/theaters"
        : null;

  return (
    <NavigationLinks activeHref={activeHref} onNavigate={onNavigate} />
  );
}

function AccountNavigationLink({
  isAuthenticated,
  isStaff,
  pathname,
  onNavigate,
  className,
}: {
  isAuthenticated: boolean;
  isStaff: boolean;
  pathname: string;
  onNavigate?: () => void;
  className: string;
}) {
  if (!isAuthenticated) {
    return <SignInLink onNavigate={onNavigate} className={className} />;
  }

  return (
    <Link
      href={isStaff ? "/admin" : "/profile"}
      onClick={onNavigate}
      aria-current={
        pathname === (isStaff ? "/admin" : "/profile") ? "page" : undefined
      }
      className={className}
    >
      {isStaff ? (
        <LayoutDashboard aria-hidden="true" className="size-4" />
      ) : (
        <UserRound aria-hidden="true" className="size-4" />
      )}
      <span>{isStaff ? "Dashboard" : "Profile"}</span>
    </Link>
  );
}

export function CustomerHeader({
  isAuthenticated,
  isStaff,
}: {
  isAuthenticated: boolean;
  isStaff: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [searchEdited, setSearchEdited] = useState(false);
  const [suggestionState, setSuggestionState] = useState<MovieSuggestionState>({
    query: "",
    status: "idle",
    items: [],
  });
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const wasSearchOpen = useRef(false);
  const fallbackActiveHref =
    pathname === "/movies" || pathname.startsWith("/movies/")
      ? "/movies"
      : pathname === "/theaters" || pathname.startsWith("/theaters/")
        ? "/theaters"
        : null;

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
      wasSearchOpen.current = true;
    } else if (wasSearchOpen.current) {
      searchTriggerRef.current?.focus();
      wasSearchOpen.current = false;
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen || !searchEdited) return;

    const timeoutId = window.setTimeout(() => {
      const query = searchValue.trim();
      router.replace(
        query ? `/movies?q=${encodeURIComponent(query)}` : "/movies",
      );
      setSearchEdited(false);
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [router, searchEdited, searchOpen, searchValue]);

  useEffect(() => {
    const query = searchValue.trim();
    if (!searchOpen || !query) return;

    const controller = new AbortController();

    const timeoutId = window.setTimeout(async () => {
      setSuggestionState({ query, status: "loading", items: [] });
      try {
        const params = new URLSearchParams({
          status: "now_showing",
          q: query,
        });
        const response = await http.get<unknown>("/api/movies", {
          params,
          signal: controller.signal,
          validateStatus: () => true,
        });
        const payload = response.data;
        if (response.status < 200 || response.status >= 300) {
          const message =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Movie suggestions could not be loaded.";
          throw new Error(message);
        }
        if (!isMovieCatalogPage(payload)) {
          throw new Error("The movie service returned an invalid suggestion list.");
        }

        setSuggestionState({
          query,
          status: "success",
          items: payload.items.slice(0, 5),
        });
      } catch (caught) {
        if (controller.signal.aborted) return;
        setSuggestionState({
          query,
          status: "error",
          items: [],
          error:
            caught instanceof Error
              ? caught.message
              : "Movie suggestions could not be loaded.",
        });
      }
    }, 250);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [searchOpen, searchValue]);

  const normalizedSearch = searchValue.trim();
  const currentSuggestionState =
    suggestionState.query === normalizedSearch ? suggestionState : null;

  function closeSearch() {
    setSearchEdited(false);
    setSearchOpen(false);
  }

  function toggleSearch() {
    if (searchOpen) {
      closeSearch();
      return;
    }

    setSearchValue(new URLSearchParams(window.location.search).get("q") ?? "");
    setSearchEdited(false);
    setSearchOpen(true);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchValue.trim();
    if (!query) return;

    closeSearch();
    setMenuOpen(false);
    router.replace(`/movies?q=${encodeURIComponent(query)}`);
  }

  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !isPublicAdminPage(pathname)) {
    return null;
  }

  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-gradient-to-b from-black/75 to-black/10 text-white backdrop-blur-md">
      <MotionReveal className="mx-auto w-full max-w-[1800px]">
      <div className="flex min-h-18 items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-12">
        <Link
          href="/"
          aria-label="Maqady Cinema home"
          className="font-cinema-display shrink-0 text-2xl font-semibold uppercase tracking-[0.12em] text-white sm:text-3xl"
        >
          MAQADY<span className="text-primary">.</span>
        </Link>

        <nav
          id="main-navigation"
          aria-label="Main navigation"
          className={`${menuOpen ? "flex" : "hidden"} absolute left-0 right-0 top-full flex-col gap-1 border-b border-white/10 bg-black/95 p-4 shadow-xl md:static md:flex md:flex-row md:items-center md:gap-7 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          <Suspense
            fallback={
              <NavigationLinks
                activeHref={fallbackActiveHref}
                onNavigate={() => setMenuOpen(false)}
              />
            }
          >
            <CurrentNavigationLinks
              pathname={pathname}
              onNavigate={() => setMenuOpen(false)}
            />
          </Suspense>
          <AccountNavigationLink
            isAuthenticated={isAuthenticated}
            isStaff={isStaff}
            pathname={pathname}
            onNavigate={() => setMenuOpen(false)}
            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white/80 transition hover:text-white md:hidden"
          />
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            ref={searchTriggerRef}
            type="button"
            aria-expanded={searchOpen}
            aria-controls="site-search"
            onClick={toggleSearch}
            className="inline-flex h-10 items-center rounded-none border border-white/20 bg-black/25 px-4 text-xs font-semibold uppercase tracking-wider text-white/90 transition hover:border-[#FF7A3D] hover:bg-black/50"
          >
            Search
          </button>
          <AccountNavigationLink
            isAuthenticated={isAuthenticated}
            isStaff={isStaff}
            pathname={pathname}
            className="hidden h-10 items-center gap-2 rounded-md bg-primary px-4 text-xs font-bold uppercase tracking-wider text-primary-foreground transition hover:bg-accent md:inline-flex"
          />
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-10 items-center justify-center rounded-md border border-white/25 text-sm font-semibold md:hidden"
          >
            {menuOpen ? (
              <span aria-hidden="true" className="text-2xl leading-none">
                ×
              </span>
            ) : (
              <svg
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              </svg>
            )}
          </button>
        </div>
      </div>
        </MotionReveal>

      <div
        id="site-search"
        aria-hidden={!searchOpen}
        inert={!searchOpen}
        onKeyDown={(event) => {
          if (event.key === "Escape") closeSearch();
        }}
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          searchOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div
          className={`min-h-0 overflow-hidden transition-transform duration-300 ease-out motion-reduce:transition-none ${
            searchOpen ? "translate-y-0" : "-translate-y-2"
          }`}
        >
          <div className="mx-auto w-full max-w-[1800px] px-5 pb-4 pt-2 sm:px-8 lg:px-12">
            <form
              id="site-search-form"
              onSubmit={submitSearch}
              className="site-search-container group flex items-center gap-3 border border-white/15 bg-[#11100f] px-3 py-2.5 shadow-xl shadow-black/30 transition-colors duration-200 motion-reduce:transition-none"
              role="search"
            >
              <label htmlFor="home-search" className="sr-only">
                Search movies by title
              </label>
              <Search
                aria-hidden="true"
                className="size-5 shrink-0 text-white/45 transition-colors group-focus-within:text-[#F2601E]"
              />
              <input
                ref={searchInputRef}
                id="home-search"
                name="q"
                type="text"
                value={searchValue}
                onChange={(event) => {
                  setSearchValue(event.target.value);
                  setSearchEdited(true);
                }}
                placeholder="Search movies by title"
                aria-controls="site-search-suggestions"
                autoComplete="off"
                className="site-search-input min-w-0 flex-1 bg-transparent py-2 text-sm text-white caret-[#F2601E] outline-none placeholder:text-white/40"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchValue("");
                    setSearchEdited(true);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear movie search"
                  className="inline-flex size-9 shrink-0 items-center justify-center text-white/55 transition-colors hover:bg-white/[0.06] hover:text-[#FF7A3D]"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeSearch}
                className="inline-flex min-h-10 shrink-0 items-center justify-center border border-white/20 bg-white/[0.03] px-4 text-sm font-medium text-white/80 transition-colors hover:border-[#FF7A3D] hover:bg-white/[0.06] hover:text-white"
              >
                Close
              </button>
            </form>

            <div
              id="site-search-suggestions"
              className="mt-2 max-h-[min(60vh,26rem)] overflow-y-auto border border-white/10 bg-[#11100f] shadow-2xl shadow-black/50"
            >
              {!normalizedSearch ? (
                <p className="px-4 py-4 text-sm text-white/55">
                  Start typing to find movies playing at Maqady.
                </p>
              ) : !currentSuggestionState ||
                currentSuggestionState.status === "loading" ? (
                <p
                  role="status"
                  className="flex items-center gap-2 px-4 py-4 text-sm text-white/60"
                >
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin text-[#F2601E] motion-reduce:animate-none"
                  />
                  Searching movies…
                </p>
              ) : currentSuggestionState.status === "error" ? (
                <p role="alert" className="px-4 py-4 text-sm text-white/60">
                  {currentSuggestionState.error}
                </p>
              ) : currentSuggestionState.items.length === 0 ? (
                <p
                  role="status"
                  className="px-4 py-4 text-sm text-white/60"
                >
                  No movies found for “{normalizedSearch}”.
                </p>
              ) : (
                <>
                  <p className="px-4 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                    Movie suggestions
                  </p>
                  <ul>
                    {currentSuggestionState.items.map((movie) => (
                      <li
                        key={movie.id}
                        className="border-t border-white/10 first:border-t-0"
                      >
                        <Link
                          href={movieHref(movie)}
                          onClick={() => {
                            closeSearch();
                            setMenuOpen(false);
                          }}
                          className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.04] focus-visible:bg-white/[0.04]"
                        >
                          <MediaImage
                            image={movie.poster}
                            alt=""
                            className="size-12 shrink-0 border border-white/10"
                            preferredVariant="small"
                            decorative
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-white transition-colors group-hover:text-[#FF7A3D]">
                              {movie.title}
                            </span>
                            <span className="mt-1 block truncate text-xs text-white/50">
                              {movie.genres
                                .slice(0, 2)
                                .map((genre) => genre.name)
                                .join(", ") || "Now showing"}
                            </span>
                          </span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 shrink-0 text-white/35 transition-colors group-hover:text-[#FF7A3D]"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t border-white/10 px-4 py-3">
                    <Link
                      href={`/movies?q=${encodeURIComponent(normalizedSearch)}`}
                      onClick={() => {
                        closeSearch();
                        setMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F2601E] transition-colors hover:text-[#FF7A3D]"
                    >
                      View all results
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

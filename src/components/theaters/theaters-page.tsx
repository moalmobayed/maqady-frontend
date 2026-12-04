"use client";

import { useMemo, useState } from "react";
import { EmptyState, ErrorState } from "@/components/ui";
import { useTheaters } from "@/lib/theaters/queries";
import type {
  Theater,
  TheatersData,
  TheatersLoadError,
} from "@/lib/theaters/types";
import { MotionReveal } from "@/components/home/motion-reveal";
import { TheaterCard } from "./theater-card";
import { TheatersFilters, type TheaterFilter, getFilteredTheaters } from "./theaters-filters";
import { TheaterMap } from "./theater-map";

const EMPTY_THEATERS: Theater[] = [];
const EMPTY_THEATERS_DATA = { items: EMPTY_THEATERS, total: 0 };

type TheatersPageProps = {
  data: TheatersData | null;
  error: TheatersLoadError | null;
};

export function TheatersPage({ data, error }: TheatersPageProps) {
  const query = useTheaters(data ?? undefined);
  const pageData = query.data ?? data;
  const queryError = query.error instanceof Error ? query.error.message : null;
  const pageError = pageData
    ? null
    : queryError
      ? { kind: "network" as const, message: queryError }
      : error;
  const [filter, setFilter] = useState<TheaterFilter>("all");
  const theaters = pageData?.items ?? EMPTY_THEATERS_DATA.items;
  const hallCount =
    pageData?.totalHalls ??
    theaters.reduce((total, theater) => total + theater.hallCount, 0);
  const filteredTheaters = useMemo(
    () => getFilteredTheaters(theaters, filter),
    [filter, theaters],
  );

  return (
    <main className="mx-auto w-full max-w-[1800px] flex-1 px-5 pb-16 pt-32 sm:px-8 lg:px-12">
      <section aria-labelledby="theaters-heading">
        <MotionReveal className="max-w-3xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            Cairo & Giza · {hallCount} halls
          </p>
          <h1
            id="theaters-heading"
            className="mt-3 font-cinema-display text-6xl font-black uppercase leading-[0.86] tracking-tight sm:text-8xl"
          >
            Theaters
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-6 text-white/55 sm:text-base">
            Find a Maqady cinema near you, check opening hours and facilities,
            and continue to the latest showtimes.
          </p>
        </MotionReveal>

        {queryError && pageData && (
          <p
            role="alert"
            className="mt-8 border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-200"
          >
            Showing the last loaded theater directory. {queryError}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => void query.refetch()}
            >
              Try again
            </button>
          </p>
        )}

        {pageError ? (
          <div className="mt-10 max-w-2xl">
            <ErrorState
              title="Theaters are unavailable"
              message={pageError.message}
              action={
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  className="border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
                >
                  Try again
                </button>
              }
            />
          </div>
        ) : pageData ? (
          <>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-white/10 py-3">
              <TheatersFilters
                theaters={theaters}
                selected={filter}
                onChange={setFilter}
              />
              <p className="text-xs uppercase tracking-[0.12em] text-white/45">
                Showing {filteredTheaters.length} of {pageData.total}
              </p>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.85fr)]">
              <div>
                {theaters.length === 0 ? (
                  <EmptyState
                    title="No theaters available"
                    description="There are no cinemas in the directory right now. Please check again shortly."
                  />
                ) : filteredTheaters.length === 0 ? (
                  <EmptyState
                    title="No theaters match this filter"
                    description="Try another view to see more Maqady cinemas."
                    action={
                      <button
                        type="button"
                        onClick={() => setFilter("all")}
                        className="border border-primary px-4 py-2 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
                      >
                        Clear filters
                      </button>
                    }
                  />
                ) : (
                  <ul className="space-y-3">
                    {filteredTheaters.map((theater, index) => (
                      <li key={theater.id}>
                        <MotionReveal delay={Math.min(index * 0.05, 0.3)}>
                          <TheaterCard theater={theater} />
                        </MotionReveal>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {theaters.length > 0 && <TheaterMap theaters={theaters} />}
            </div>
          </>
        ) : query.isPending ? (
          <p role="status" className="mt-10 text-sm text-white/55">
            Loading theaters…
          </p>
        ) : null}
      </section>
    </main>
  );
}

import { Skeleton } from "@/components/ui";

export default function HomeLoading() {
  return (
    <div className="flex flex-1 flex-col" aria-busy="true">
      <p role="status" className="sr-only">
        Loading home page
      </p>

      <section
        aria-label="Loading featured movies"
        className="relative isolate bg-black"
      >
        <div className="relative min-h-[38rem] overflow-hidden sm:min-h-[44rem] lg:min-h-[min(82svh,780px)]">
          <Skeleton
            className="absolute inset-0 opacity-40"
            label="Loading featured movie backdrop"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-black/90 via-black/55 to-black/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/80 via-transparent to-black/35"
          />
          <div className="relative z-10 flex min-h-[38rem] flex-col justify-center px-6 pb-28 pt-32 sm:min-h-[44rem] sm:px-10 sm:pb-32 lg:min-h-[min(82svh,780px)] lg:px-16">
            <div className="max-w-5xl">
              <Skeleton
                className="mb-5 h-4 w-36"
                label="Loading featured movie label"
              />
              <Skeleton
                className="h-12 w-4/5 max-w-5xl sm:h-16 md:h-20 lg:h-24"
                label="Loading featured movie title"
              />
              <div className="mt-5 flex flex-wrap gap-3">
                <Skeleton className="h-3 w-20" label="Loading movie genre" />
                <Skeleton className="h-3 w-16" label="Loading movie runtime" />
                <Skeleton className="h-3 w-12" label="Loading age rating" />
              </div>
              <div className="mt-5 max-w-xl space-y-2">
                <Skeleton className="h-4 w-full" label="Loading movie synopsis" />
                <Skeleton className="h-4 w-4/5" label="Loading movie synopsis" />
                <Skeleton className="h-4 w-3/5" label="Loading movie synopsis" />
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Skeleton className="h-12 w-36" label="Loading ticket action" />
                <Skeleton className="h-12 w-40" label="Loading movie details action" />
              </div>
            </div>
          </div>
        </div>

        <div className="w-full border-y border-white/10 bg-[#0b0b0b] px-4 py-4 sm:px-8 lg:px-12">
          <ul
            aria-label="Loading featured movie selection"
            className="grid w-full grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-5 sm:gap-x-4"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <li key={index} className="min-w-0">
                <div className="relative mb-2">
                  <Skeleton
                    className="aspect-[16/8] w-full"
                    label={`Loading featured movie ${index + 1}`}
                  />
                  <Skeleton
                    className="absolute left-2 top-2 h-3 w-5"
                    label={`Loading featured movie position ${index + 1}`}
                  />
                </div>
                <Skeleton
                  className="h-3 w-4/5"
                  label={`Loading featured movie title ${index + 1}`}
                />
                <Skeleton
                  className="mt-2 h-1 w-full"
                  label={`Loading featured movie progress ${index + 1}`}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-label="Loading upcoming showtimes today"
        className="w-full border-y border-white/10 bg-[#0b0b0b]"
      >
        <div className="mx-auto flex w-full max-w-[1800px] flex-col gap-2 px-5 py-3 sm:px-8 md:flex-row md:items-center lg:px-12">
          <Skeleton
            className="h-3 w-28 shrink-0"
            label="Loading showtime ticker heading"
          />
          <div className="flex min-w-0 flex-1 gap-7 overflow-hidden md:pl-5">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="flex shrink-0 items-center gap-2">
                <Skeleton
                  className="h-3 w-32"
                  label={`Loading showtime movie ${index + 1}`}
                />
                <Skeleton
                  className="h-3 w-8"
                  label={`Loading next showtime label ${index + 1}`}
                />
                <Skeleton
                  className="h-3 w-8"
                  label={`Loading showtime time ${index + 1}`}
                />
                <Skeleton
                  className="h-3 w-20"
                  label={`Loading showtime cinema ${index + 1}`}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      <main
        aria-label="Loading home content"
        className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col gap-14 px-5 py-10 sm:gap-16 sm:px-8 sm:py-14"
      >
        <section aria-label="Loading movie genres" className="space-y-3">
          <Skeleton className="h-3 w-32" label="Loading genre heading" />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
            {["w-36", "w-44", "w-28", "w-40"].map((width, index) => (
              <div key={index} className="flex items-center gap-3 sm:gap-4">
                <Skeleton
                  className={`h-10 ${width} sm:h-12`}
                  label={`Loading genre ${index + 1}`}
                />
                {index < 3 && (
                  <Skeleton
                    className="h-9 w-3 sm:h-11"
                    label="Loading genre separator"
                  />
                )}
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Loading now showing movies" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-3">
            <div className="space-y-2">
              <Skeleton
                className="h-3 w-28"
                label="Loading movie section description"
              />
              <Skeleton
                className="h-10 w-56 sm:h-12 sm:w-72"
                label="Loading now showing heading"
              />
            </div>
            <Skeleton className="h-5 w-20" label="Loading all movies link" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
            {Array.from({ length: 6 }, (_, index) => (
              <article key={index} className="min-w-0">
                <div className="relative">
                  <Skeleton
                    className="aspect-[2/3] w-full"
                    label={`Loading movie poster ${index + 1}`}
                  />
                  <Skeleton
                    className="absolute left-2 top-2 h-4 w-6"
                    label={`Loading movie position ${index + 1}`}
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <Skeleton
                    className="h-4 w-4/5"
                    label={`Loading movie title ${index + 1}`}
                  />
                  <Skeleton
                    className="h-3 w-6 shrink-0"
                    label={`Loading movie age rating ${index + 1}`}
                  />
                </div>
                <Skeleton
                  className="mt-2 h-3 w-2/3"
                  label={`Loading movie details ${index + 1}`}
                />
              </article>
            ))}
          </div>
        </section>

        <section aria-label="Loading upcoming movies" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-3">
            <div className="space-y-2">
              <Skeleton
                className="h-3 w-32"
                label="Loading upcoming section description"
              />
              <Skeleton
                className="h-10 w-64 sm:h-12 sm:w-80"
                label="Loading upcoming movies heading"
              />
            </div>
            <Skeleton className="h-5 w-20" label="Loading upcoming movies link" />
          </div>
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index}>
                <div className="grid grid-cols-[5.5rem_3.5rem_minmax(0,1fr)] items-center gap-3 py-4 sm:grid-cols-[8rem_4rem_minmax(0,1fr)_8rem_auto] sm:gap-5 sm:py-5">
                  <Skeleton
                    className="h-6 w-20 sm:h-8 sm:w-28"
                    label={`Loading release date ${index + 1}`}
                  />
                  <Skeleton
                    className="h-[4.75rem] w-14 sm:h-24 sm:w-16"
                    label={`Loading upcoming movie poster ${index + 1}`}
                  />
                  <div className="min-w-0 space-y-2">
                    <Skeleton
                      className="h-5 w-4/5"
                      label={`Loading upcoming movie title ${index + 1}`}
                    />
                    <Skeleton
                      className="h-3 w-2/5 sm:hidden"
                      label={`Loading upcoming movie genre ${index + 1}`}
                    />
                  </div>
                  <Skeleton
                    className="hidden h-3 w-24 sm:block"
                    label={`Loading upcoming movie genre ${index + 1}`}
                  />
                  <Skeleton
                    className="hidden h-3 w-16 sm:block"
                    label={`Loading upcoming movie details link ${index + 1}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Loading cinemas near you" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-3">
            <div className="space-y-2">
              <Skeleton
                className="h-3 w-28"
                label="Loading cinema section description"
              />
              <Skeleton
                className="h-10 w-56 sm:h-12 sm:w-72"
                label="Loading cinemas heading"
              />
            </div>
            <Skeleton className="h-5 w-24" label="Loading cinema map link" />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <article
                key={index}
                className="h-full overflow-hidden border border-white/10 bg-[#151312]"
              >
                <Skeleton
                  className="aspect-[16/9] w-full"
                  label={`Loading cinema image ${index + 1}`}
                />
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="space-y-2">
                    <Skeleton
                      className="h-6 w-4/5"
                      label={`Loading cinema name ${index + 1}`}
                    />
                    <Skeleton
                      className="h-4 w-2/5"
                      label={`Loading cinema district ${index + 1}`}
                    />
                  </div>
                  <Skeleton
                    className="h-4 w-full"
                    label={`Loading cinema address ${index + 1}`}
                  />
                  <Skeleton
                    className="h-4 w-2/3"
                    label={`Loading cinema opening status ${index + 1}`}
                  />
                  <div className="border-t border-white/10 pt-3">
                    <Skeleton
                      className="h-4 w-3/4"
                      label={`Loading cinema facilities ${index + 1}`}
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

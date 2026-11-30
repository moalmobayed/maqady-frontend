import { Skeleton } from "@/components/ui";

export default function MovieDetailsLoading() {
  return (
    <main
      aria-label="Loading movie details"
      className="mx-auto w-full max-w-[1600px] flex-1 px-5 pb-16 pt-28 sm:px-8 sm:pt-32 lg:px-12"
    >
      <nav aria-label="Loading breadcrumb" className="mb-5">
        <Skeleton className="h-4 w-56" label="Loading breadcrumb" />
      </nav>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 flex-1">
          <Skeleton className="mb-2 h-3 w-24" label="Loading movie status" />
          <Skeleton
            className="h-12 w-3/4 max-w-3xl sm:h-14 lg:h-16"
            label="Loading movie title"
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Skeleton className="h-4 w-32" label="Loading movie genre" />
            <Skeleton className="h-4 w-20" label="Loading movie runtime" />
            <Skeleton className="h-4 w-14" label="Loading movie rating" />
            <Skeleton className="h-4 w-28" label="Loading release date" />
          </div>
        </div>
        <Skeleton
          className="h-5 w-40"
          label="Loading cinema availability"
        />
      </header>

      <section
        aria-label="Loading movie media gallery"
        className="relative left-1/2 mb-10 grid w-[calc(100vw-2.5rem)] -translate-x-1/2 gap-3 sm:w-[calc(100vw-4rem)] sm:grid-cols-[minmax(9rem,0.32fr)_minmax(0,1fr)] lg:w-[calc(100vw-6rem)] xl:grid-cols-[minmax(17rem,0.35fr)_minmax(0,1fr)_minmax(12rem,0.25fr)]"
      >
        <Skeleton
          className="mx-auto aspect-[2/3] w-full max-w-xs sm:mx-0 sm:max-w-none"
          label="Loading movie poster"
        />
        <div className="min-w-0 space-y-3">
          <Skeleton className="aspect-video w-full" label="Loading featured media" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton
                key={index}
                className="aspect-video w-28 shrink-0"
                label="Loading gallery thumbnail"
              />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 content-start gap-3 sm:col-span-2 xl:col-span-1 xl:h-full xl:grid-cols-1 xl:grid-rows-2 xl:content-stretch">
          <Skeleton className="aspect-video w-full" label="Loading video preview" />
          <Skeleton className="aspect-video w-full" label="Loading photo preview" />
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,2.15fr)_minmax(19rem,1fr)] lg:gap-16">
        <section className="min-w-0 space-y-6" aria-label="Loading movie overview">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-24" label="Loading movie genre" />
            <Skeleton className="h-9 w-32" label="Loading movie genre" />
            <Skeleton className="h-9 w-20" label="Loading movie genre" />
          </div>
          <div className="space-y-3">
            <Skeleton className="h-5 w-full" label="Loading synopsis" />
            <Skeleton className="h-5 w-full" label="Loading synopsis" />
            <Skeleton className="h-5 w-11/12" label="Loading synopsis" />
            <Skeleton className="h-5 w-4/5" label="Loading synopsis" />
          </div>
          <div className="divide-y divide-white/15 border-y border-white/15">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="grid grid-cols-[6.25rem_minmax(0,1fr)] gap-2 py-4 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-14"
              >
                <Skeleton className="h-4 w-16" label="Loading movie credit" />
                <Skeleton className="h-4 w-3/4" label="Loading movie credit" />
              </div>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4" aria-label="Loading booking options">
          <Skeleton className="h-16 w-full" label="Loading ticket action" />
          <Skeleton className="h-16 w-full" label="Loading trailer action" />
          <div className="mt-1 space-y-4 border border-white/15 p-5">
            <Skeleton className="h-5 w-full" label="Loading showtime summary" />
            <Skeleton className="h-5 w-4/5" label="Loading showtime summary" />
            <Skeleton className="h-5 w-3/5" label="Loading showtime summary" />
          </div>
        </aside>
      </div>

      <div className="mt-16 space-y-16 sm:mt-20 sm:space-y-20">
        <section
          aria-label="Loading showtimes"
          className="scroll-mt-8 rounded-sm border border-white/10 bg-[#11100f] p-4 sm:p-6 lg:p-8"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Skeleton className="mb-2 h-3 w-36" label="Loading showtime heading" />
              <Skeleton className="h-10 w-48" label="Loading showtimes title" />
            </div>
            <Skeleton className="h-4 w-56" label="Loading showtime timezone" />
          </div>
          <div className="mb-5 grid grid-cols-4 gap-2 overflow-hidden pb-2 sm:grid-cols-7">
            {Array.from({ length: 7 }, (_, index) => (
              <Skeleton
                key={index}
                className="h-24 w-full"
                label="Loading showtime date"
              />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(12rem,0.65fr)_minmax(0,1.8fr)]">
            <div className="space-y-2">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton
                  key={index}
                  className="h-16 w-full"
                  label="Loading cinema option"
                />
              ))}
            </div>
            <div className="min-w-0">
              <Skeleton className="mb-3 h-4 w-48" label="Loading selected cinema" />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }, (_, index) => (
                  <Skeleton
                    key={index}
                    className="min-h-36 w-full"
                    label="Loading showtime option"
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-4 w-64" label="Loading booking selection" />
            <Skeleton className="h-12 w-40" label="Loading seat action" />
          </div>
        </section>

        <section aria-label="Loading cast and crew">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
            <Skeleton className="h-12 w-64 sm:h-14 sm:w-80" label="Loading cast heading" />
            <Skeleton className="h-8 w-36" label="Loading cast count" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 lg:grid-cols-8 lg:gap-x-5">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="flex min-w-0 flex-col items-center">
                <Skeleton
                  className="mb-3 size-20 overflow-hidden rounded-full sm:size-24"
                  label="Loading cast member"
                />
                <Skeleton className="h-4 w-4/5" label="Loading cast member name" />
                <Skeleton className="mt-2 h-3 w-3/5" label="Loading cast member role" />
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Loading movie videos">
          <div className="mb-6 flex items-end justify-between gap-3">
            <Skeleton className="h-10 w-44 sm:h-12" label="Loading videos heading" />
            <Skeleton className="h-4 w-36" label="Loading videos description" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index}>
                <Skeleton className="aspect-video w-full" label="Loading video thumbnail" />
                <Skeleton className="mt-3 h-4 w-4/5" label="Loading video title" />
                <Skeleton className="mt-2 h-3 w-2/5" label="Loading video type" />
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Loading movie photos">
          <div className="mb-6 flex items-end justify-between gap-3">
            <Skeleton className="h-10 w-44 sm:h-12" label="Loading photos heading" />
            <Skeleton className="h-4 w-28" label="Loading photos description" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Skeleton
              className="col-span-2 row-span-2 aspect-[4/3] w-full"
              label="Loading movie photo"
            />
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton
                key={index}
                className="aspect-video w-full"
                label="Loading movie photo"
              />
            ))}
          </div>
        </section>

        <section aria-label="Loading similar movies">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <Skeleton className="h-10 w-64 sm:h-12" label="Loading recommendations heading" />
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index}>
                <Skeleton className="aspect-[2/3] w-full" label="Loading recommended movie poster" />
                <Skeleton className="mt-4 h-4 w-4/5" label="Loading recommended movie title" />
                <Skeleton className="mt-2 h-3 w-3/5" label="Loading recommended movie details" />
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Loading movie details">
          <Skeleton className="mb-5 h-10 w-40 sm:h-12" label="Loading details heading" />
          <div className="grid grid-cols-2 border-t border-white/10 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="border-b border-white/10 py-4 pr-4 sm:py-5">
                <Skeleton className="h-3 w-20" label="Loading detail label" />
                <Skeleton className="mt-2 h-4 w-4/5" label="Loading detail value" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

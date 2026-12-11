import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-[1320px] space-y-4"
    >
      <p role="status" className="sr-only">
        Loading new showtime form
      </p>

      <Skeleton className="h-4 w-20" label="Loading schedule link" />
      <header className="space-y-2">
        <Skeleton className="h-3 w-36" label="Loading showtime section" />
        <Skeleton className="h-12 w-64 sm:h-14 sm:w-80" label="Loading page title" />
      </header>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <section
          aria-label="Showtime form loading"
          className="space-y-5 border border-white/[0.08] bg-[#151311] p-4 sm:p-5"
        >
          <div>
            <Skeleton className="mb-2 h-3 w-16" label="Loading movie field label" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="flex min-h-[58px] items-center gap-2 border border-white/[0.08] p-2"
                >
                  <Skeleton className="size-8 shrink-0" label={`Loading movie ${index + 1} icon`} />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3 w-4/5" label={`Loading movie ${index + 1} title`} />
                    <Skeleton className="h-2.5 w-12" label={`Loading movie ${index + 1} runtime`} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr]">
            <div>
              <Skeleton className="mb-2 h-3 w-20" label="Loading theater field label" />
              <Skeleton className="h-9 w-48" label="Loading theater choice" />
            </div>
            <div>
              <Skeleton className="mb-2 h-3 w-12" label="Loading hall field label" />
              <div className="grid grid-cols-3 gap-1.5">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-9 w-full" label={`Loading hall ${index + 1} choice`} />
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-12" label="Loading dates field label" />
              <Skeleton className="h-2.5 w-28" label="Loading date guidance" />
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
              {Array.from({ length: 7 }, (_, index) => (
                <Skeleton key={index} className="h-[54px] w-full" label={`Loading date ${index + 1}`} />
              ))}
            </div>
          </div>

          <div>
            <Skeleton className="mb-2 h-3 w-24" label="Loading start-time field label" />
            <Skeleton className="h-10 w-full" label="Loading start-time input" />
          </div>

          <div>
            <Skeleton className="mb-2 h-3 w-32" label="Loading prices field label" />
            <div className="grid grid-cols-3 gap-2">
              {["front", "middle", "back"].map((zone) => (
                <Skeleton key={zone} className="h-10 w-full" label={`Loading ${zone} price input`} />
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-4 border border-orange-500/20 bg-[#151311] p-4 sm:p-5 xl:sticky xl:top-24">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" label="Loading availability title" />
            <Skeleton className="h-3 w-full" label="Loading selected schedule summary" />
            <Skeleton className="h-3 w-4/5" label="Loading schedule details" />
          </div>
          <div className="space-y-1.5">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-14 w-full" label={`Loading availability result ${index + 1}`} />
            ))}
          </div>
          <Skeleton className="h-8 w-40" label="Loading skip unavailable option" />
          <Skeleton className="h-11 w-full" label="Loading create showtimes button" />
        </aside>
      </div>
    </div>
  );
}

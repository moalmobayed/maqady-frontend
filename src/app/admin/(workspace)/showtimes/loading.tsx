import { Skeleton } from "@/components/ui";

const timelineLabels = ["12", "14", "16", "18", "20", "22", "00", "02"];

export default function Loading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-[1600px] space-y-4"
    >
      <p role="status" className="sr-only">
        Loading showtime schedule
      </p>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-48" label="Loading theater and date" />
          <Skeleton className="h-12 w-56 sm:h-14 sm:w-64" label="Loading showtimes title" />
          <Skeleton className="h-3 w-32" label="Loading schedule summary" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-32" label="Loading schedule view controls" />
          <Skeleton className="h-10 w-36" label="Loading new showtime button" />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-9 w-56" label="Loading theater selector" />
        <Skeleton className="h-3 w-40" label="Loading timezone note" />
      </div>

      <div className="overflow-x-auto border border-white/[0.08] bg-[#151311]">
        <div className="grid min-w-[700px] grid-cols-7">
          {Array.from({ length: 7 }, (_, index) => (
            <div
              key={index}
              className="flex min-h-[58px] flex-col items-center justify-center gap-2 border-b-2 border-transparent px-2"
            >
              <Skeleton className="h-3 w-14" label={`Loading date ${index + 1}`} />
              <Skeleton className="h-2.5 w-12" label={`Loading showtime count ${index + 1}`} />
            </div>
          ))}
        </div>
      </div>

      <section
        aria-label="Showtime timeline loading"
        className="overflow-hidden border border-white/[0.08] bg-[#151311]"
      >
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="grid grid-cols-[116px_minmax(0,1fr)] border-b border-white/[0.07]">
              <div className="border-r border-white/[0.07]" />
              <div className="grid grid-cols-7">
                {timelineLabels.map((label, index) => (
                  <Skeleton
                    key={`${label}-${index}`}
                    className="mx-auto my-3 h-3 w-8"
                    label={`Loading timeline time ${label}:00`}
                  />
                ))}
              </div>
            </div>

            {Array.from({ length: 8 }, (_, row) => (
              <div
                key={row}
                className="grid min-h-[67px] grid-cols-[116px_minmax(0,1fr)] border-b border-white/[0.05] last:border-b-0"
              >
                <div className="flex flex-col justify-center gap-2 border-r border-white/[0.07] px-3">
                  <Skeleton className="h-3 w-14" label={`Loading hall ${row + 1}`} />
                  <Skeleton className="h-2.5 w-16" label={`Loading hall ${row + 1} capacity`} />
                </div>
                <div className="relative my-1.5 bg-[repeating-linear-gradient(to_right,transparent_0,transparent_calc(14.285%_-_1px),rgb(255_255_255_/_0.045)_calc(14.285%_-_1px),rgb(255_255_255_/_0.045)_14.285%)]">
                  {[0, 1, 2].slice(0, row % 3 + 1).map((bar) => (
                    <div
                      key={bar}
                      className="absolute top-2 h-[48px]"
                      style={{
                        left: `${8 + bar * 28}%`,
                        width: `${18 + ((row + bar) % 3) * 5}%`,
                      }}
                    >
                      <Skeleton
                        className="h-full w-full"
                        label={`Loading showtime ${bar + 1} in hall ${row + 1}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

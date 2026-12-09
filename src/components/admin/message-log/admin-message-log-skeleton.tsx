import { Skeleton } from "@/components/ui";

export function AdminMessageLogSkeleton() {
  return (
    <section
      aria-busy="true"
      className="min-w-0 border border-white/[0.07] bg-[#151311]"
    >
      <p role="status" className="sr-only">
        Loading message log
      </p>
      <div className="space-y-2 border-b border-white/[0.06] p-4">
        <Skeleton className="h-3 w-36" label="Loading message log section" />
        <Skeleton className="h-11 w-64" label="Loading message log title" />
        <Skeleton className="h-4 w-3/4" label="Loading message log description" />
      </div>
      <div className="overflow-x-auto p-4">
        <div className="min-w-[790px]">
          <div className="grid grid-cols-[70px_90px_180px_minmax(250px,1fr)_90px_60px] gap-3 border-b border-white/[0.08] pb-3">
            {["time", "channel", "recipient", "message", "status", "action"].map(
              (label) => (
                <Skeleton
                  key={label}
                  className="h-3 w-14"
                  label={`Loading ${label} heading`}
                />
              ),
            )}
          </div>
          {Array.from({ length: 7 }, (_, index) => (
            <div
              key={index}
              className="grid grid-cols-[70px_90px_180px_minmax(250px,1fr)_90px_60px] items-center gap-3 border-b border-white/[0.06] py-3"
            >
              <Skeleton className="h-3 w-10" label={`Loading time ${index + 1}`} />
              <Skeleton className="h-3 w-14" label={`Loading channel ${index + 1}`} />
              <Skeleton className="h-3 w-28" label={`Loading recipient ${index + 1}`} />
              <Skeleton className="h-3 w-48" label={`Loading message ${index + 1}`} />
              <Skeleton className="h-5 w-14" label={`Loading status ${index + 1}`} />
              <Skeleton className="size-8" label={`Loading action ${index + 1}`} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

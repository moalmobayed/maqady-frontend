import { Skeleton } from "@/components/ui";

export function AdminActivityLogSkeleton() {
  return (
    <section
      aria-busy="true"
      className="min-w-0 border border-white/[0.07] bg-[#151311]"
    >
      <p role="status" className="sr-only">
        Loading activity log
      </p>
      <header className="flex min-h-11 items-center border-b border-white/[0.06] px-4 sm:px-5">
        <Skeleton className="h-5 w-36" label="Loading activity heading" />
      </header>
      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-6 gap-4 border-b border-white/[0.08] pb-3">
          {["time", "action", "actor", "entity", "booking", "details"].map(
            (column) => (
              <Skeleton
                key={column}
                className="h-3 w-16"
                label={`Loading ${column} column`}
              />
            ),
          )}
        </div>
        {Array.from({ length: 7 }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-6 items-center gap-4 border-b border-white/[0.06] pb-4"
          >
            <Skeleton className="h-4 w-24" label={`Loading time ${index + 1}`} />
            <Skeleton
              className="h-6 w-28"
              label={`Loading action ${index + 1}`}
            />
            <Skeleton className="h-4 w-24" label={`Loading actor ${index + 1}`} />
            <Skeleton
              className="h-4 w-20"
              label={`Loading entity ${index + 1}`}
            />
            <Skeleton
              className="h-4 w-24"
              label={`Loading booking ${index + 1}`}
            />
            <Skeleton
              className="h-4 w-28"
              label={`Loading details ${index + 1}`}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

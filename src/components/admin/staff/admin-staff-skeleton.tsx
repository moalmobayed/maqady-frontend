import { Skeleton } from "@/components/ui";

export function AdminStaffSkeleton() {
  return (
    <section
      aria-busy="true"
      className="min-w-0 border border-white/[0.07] bg-[#151311]"
    >
      <p role="status" className="sr-only">
        Loading staff
      </p>
      <div className="grid grid-cols-[minmax(190px,1.3fr)_minmax(130px,0.8fr)_100px_minmax(150px,1fr)_120px_100px] gap-4 border-b border-white/[0.08] px-4 py-3">
        {["staff member", "role", "status", "last sign-in", "added", "actions"].map(
          (column) => (
            <Skeleton
              key={column}
              className="h-3 w-16"
              label={`Loading ${column} column`}
            />
          ),
        )}
      </div>
      <div className="space-y-4 p-4">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="grid grid-cols-[minmax(190px,1.3fr)_minmax(130px,0.8fr)_100px_minmax(150px,1fr)_120px_100px] items-center gap-4 border-b border-white/[0.06] pb-4"
          >
            <div className="flex items-center gap-3">
              <Skeleton
                className="size-9 rounded-full"
                label={`Loading staff avatar ${index + 1}`}
              />
              <div className="space-y-2">
                <Skeleton
                  className="h-3 w-28"
                  label={`Loading staff name ${index + 1}`}
                />
                <Skeleton
                  className="h-3 w-36"
                  label={`Loading staff email ${index + 1}`}
                />
              </div>
            </div>
            <Skeleton className="h-5 w-20" label={`Loading role ${index + 1}`} />
            <Skeleton className="h-5 w-16" label={`Loading status ${index + 1}`} />
            <Skeleton
              className="h-3 w-28"
              label={`Loading last sign-in ${index + 1}`}
            />
            <Skeleton className="h-3 w-24" label={`Loading date added ${index + 1}`} />
            <Skeleton className="h-8 w-16" label={`Loading actions ${index + 1}`} />
          </div>
        ))}
      </div>
    </section>
  );
}

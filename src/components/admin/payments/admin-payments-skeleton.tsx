import { Skeleton } from "@/components/ui";

export function AdminPaymentsSkeleton() {
  return (
    <section
      aria-busy="true"
      className="min-w-0 border border-white/[0.07] bg-[#151311]"
    >
      <p role="status" className="sr-only">
        Loading payments
      </p>
      <div className="space-y-2 border-b border-white/[0.06] p-4">
        <Skeleton className="h-3 w-36" label="Loading payments section" />
        <Skeleton className="h-11 w-64" label="Loading payments title" />
        <Skeleton className="h-4 w-3/4" label="Loading payment description" />
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-24"
            label={`Loading payment summary ${index + 1}`}
          />
        ))}
      </div>
      <div className="overflow-x-auto p-4">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[100px_130px_150px_120px_100px_120px_160px_130px] gap-3 border-b border-white/[0.08] pb-3">
            {[
              "time",
              "booking",
              "customer",
              "method",
              "status",
              "amount",
              "theater",
              "reference",
            ].map((label) => (
              <Skeleton
                key={label}
                className="h-3 w-14"
                label={`Loading ${label} heading`}
              />
            ))}
          </div>
          {Array.from({ length: 7 }, (_, index) => (
            <div
              key={index}
              className="grid grid-cols-[100px_130px_150px_120px_100px_120px_160px_130px] items-center gap-3 border-b border-white/[0.06] py-3"
            >
              {Array.from({ length: 8 }, (_, column) => (
                <Skeleton
                  key={column}
                  className="h-3 w-20"
                  label={`Loading payment ${index + 1} column ${column + 1}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import { Skeleton } from "@/components/ui";

const columns = [
  "Customer",
  "Phone",
  "Joined",
  "Bookings",
  "Spent",
  "Last booking",
  "Status",
  "Actions",
];

export function AdminCustomersSkeleton() {
  return (
    <div className="mx-auto max-w-[1600px]" aria-busy="true">
      <p role="status" className="sr-only">
        Loading customer accounts
      </p>

      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-36" label="Loading customer section" />
          <Skeleton className="h-11 w-56 sm:h-12" label="Loading customers title" />
          <Skeleton className="h-4 w-72 max-w-full" label="Loading customer description" />
        </div>
        <Skeleton className="h-10 w-24" label="Loading customer export action" />
      </header>

      <section className="border border-white/[0.07] bg-[#151311]">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-9 w-full max-w-md" label="Loading customer search" />
          <div className="flex items-center gap-1">
            {["all", "active", "blocked"].map((filter) => (
              <Skeleton
                key={filter}
                className="h-8 w-16"
                label={`Loading ${filter} customer filter`}
              />
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="admin-data-table w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                {columns.map((column) => (
                  <th key={column} scope="col" className="px-3 py-3 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, index) => (
                <tr
                  key={index}
                  className="border-b border-white/[0.06] last:border-b-0"
                >
                  <td className="px-3 py-3">
                    <div className="flex min-w-52 items-center gap-2.5">
                      <Skeleton
                        className="size-9 shrink-0 rounded-full"
                        label={`Loading customer avatar ${index + 1}`}
                      />
                      <div className="min-w-0 space-y-2">
                        <Skeleton
                          className="h-3 w-28"
                          label={`Loading customer name ${index + 1}`}
                        />
                        <Skeleton
                          className="h-3 w-36"
                          label={`Loading customer email ${index + 1}`}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="h-3 w-24" label={`Loading phone ${index + 1}`} />
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="h-3 w-16" label={`Loading joined date ${index + 1}`} />
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="h-3 w-8" label={`Loading bookings ${index + 1}`} />
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="h-3 w-20" label={`Loading spend ${index + 1}`} />
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="h-3 w-20" label={`Loading last booking ${index + 1}`} />
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="h-5 w-16" label={`Loading status ${index + 1}`} />
                  </td>
                  <td className="px-3 py-3">
                    <Skeleton className="size-8" label={`Loading actions ${index + 1}`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

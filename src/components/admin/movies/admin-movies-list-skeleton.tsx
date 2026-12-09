import { Skeleton } from "@/components/ui";
import { AdminMoviePrototypeNotice } from "./admin-movie-shared";

const rowIndexes = Array.from({ length: 6 }, (_, index) => index);
const statusFilterWidths = ["w-14", "w-20", "w-20", "w-12", "w-16"];

export function AdminMoviesListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-[1600px] space-y-5"
    >
      <p role="status" className="sr-only">
        Loading movies catalog
      </p>
      <AdminMoviePrototypeNotice />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-16" label="Loading catalog label" />
          <Skeleton className="h-12 w-52 sm:h-14 sm:w-64" label="Loading movies title" />
          <Skeleton className="h-4 w-36" label="Loading catalog total" />
        </div>
        <Skeleton className="h-10 w-32" label="Loading add movie button" />
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Skeleton
          className="h-10 w-full xl:max-w-sm"
          label="Loading movie search"
        />
        <div className="flex min-w-0 gap-1 border border-white/[0.08] bg-[#151311] p-1">
          {statusFilterWidths.map((width, index) => (
            <Skeleton
              key={index}
              className={`h-8 ${width} shrink-0`}
              label={`Loading movie status filter ${index + 1}`}
            />
          ))}
        </div>
      </div>

      <div className="overflow-hidden border border-white/[0.08] bg-[#151311]">
        <div className="overflow-x-auto">
          <table
            aria-label="Movies catalog"
            className="admin-data-table w-full min-w-[980px] text-left"
          >
            <thead className="border-b border-white/[0.07] bg-white/[0.025]">
              <tr>
                <th scope="col" className="w-10 px-3 py-3">
                  <Skeleton className="size-3.5" label="Loading select all" />
                </th>
                {[
                  ["title", "min-w-64"],
                  ["genres", "min-w-40"],
                  ["release date", "min-w-28"],
                  ["status", "min-w-32"],
                  ["showtimes", ""],
                  ["media", ""],
                  ["cast", ""],
                  ["30-day revenue", "min-w-28"],
                  ["actions", ""],
                ].map(([label, width]) => (
                  <th
                    key={label}
                    scope="col"
                    className={`${width} px-3 py-3`}
                  >
                    <Skeleton
                      className={`h-3 ${
                        label === "title"
                          ? "w-12"
                          : label === "30-day revenue"
                            ? "ml-auto w-20"
                            : "w-14"
                      }`}
                      label={`Loading ${label} column`}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.055]">
              {rowIndexes.map((row) => (
                <tr key={row}>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="size-3.5"
                      label={`Loading movie ${row + 1} selection`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-3">
                      <Skeleton
                        className="h-12 w-8 shrink-0"
                        label={`Loading movie ${row + 1} poster`}
                      />
                      <div className="space-y-2">
                        <Skeleton
                          className="h-3 w-32"
                          label={`Loading movie ${row + 1} title`}
                        />
                        <Skeleton
                          className="h-2.5 w-20"
                          label={`Loading movie ${row + 1} details`}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="h-3 w-28"
                      label={`Loading movie ${row + 1} genres`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="h-3 w-20"
                      label={`Loading movie ${row + 1} release date`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="h-6 w-24"
                      label={`Loading movie ${row + 1} status`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="mx-auto h-3 w-6"
                      label={`Loading movie ${row + 1} showtimes`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="mx-auto h-3 w-12"
                      label={`Loading movie ${row + 1} media counts`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="mx-auto h-3 w-6"
                      label={`Loading movie ${row + 1} cast count`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <Skeleton
                      className="ml-auto h-3 w-10"
                      label={`Loading movie ${row + 1} revenue`}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1">
                      <Skeleton
                        className="size-8"
                        label={`Loading movie ${row + 1} edit action`}
                      />
                      <Skeleton
                        className="size-8"
                        label={`Loading movie ${row + 1} archive action`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3">
          <Skeleton className="h-3 w-52" label="Loading catalog pagination" />
          <Skeleton className="h-8 w-24" label="Loading load more button" />
        </div>
      </div>
    </div>
  );
}

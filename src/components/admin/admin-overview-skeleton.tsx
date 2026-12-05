import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui";

function PanelSkeleton({
  titleWidth,
  children,
}: {
  titleWidth: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 border border-white/[0.07] bg-[#151311]">
      <header className="flex min-h-11 items-center border-b border-white/[0.06] px-4 sm:px-5">
        <Skeleton className={`h-5 ${titleWidth}`} label="Loading panel title" />
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function AdminOverviewSkeleton() {
  return (
    <div
      aria-busy="true"
      className="mx-auto max-w-[1600px] space-y-5"
    >
      <p role="status" className="sr-only">
        Loading overview analytics
      </p>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" label="Loading cinema scope" />
          <Skeleton className="h-12 w-64 sm:h-14" label="Loading overview title" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton
              key={index}
              className="h-10 w-20"
              label={`Loading timeframe option ${index + 1}`}
            />
          ))}
          <Skeleton className="h-10 w-32" label="Loading export button" />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-8 w-24"
            label={`Loading cinema filter ${index + 1}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <section
            key={index}
            className="min-w-0 border border-white/[0.07] bg-[#151311] p-3.5 sm:p-4"
          >
            <Skeleton
              className="h-3 w-24"
              label={`Loading metric ${index + 1} label`}
            />
            <Skeleton
              className="mt-4 h-8 w-3/4"
              label={`Loading metric ${index + 1} value`}
            />
            <Skeleton
              className="mt-3 h-3 w-2/3"
              label={`Loading metric ${index + 1} comparison`}
            />
          </section>
        ))}
      </div>

      <PanelSkeleton titleWidth="w-48">
        <Skeleton className="h-56 w-full" label="Loading revenue trend chart" />
      </PanelSkeleton>

      <PanelSkeleton titleWidth="w-48">
        <div className="overflow-x-auto">
          <div className="min-w-[980px] space-y-4">
            <div className="grid grid-cols-[160px_minmax(190px,1.3fr)_70px_90px_120px_minmax(190px,1.2fr)_80px] gap-3 border-b border-white/[0.08] pb-3">
              {[
                "theater",
                "revenue",
                "tickets",
                "occupancy",
                "average",
                "sales channels",
                "comparison",
              ].map((column) => (
                <Skeleton
                  key={column}
                  className="h-3 w-16"
                  label={`Loading ${column} column`}
                />
              ))}
            </div>
            {Array.from({ length: 8 }, (_, row) => (
              <div
                key={row}
                className="grid grid-cols-[160px_minmax(190px,1.3fr)_70px_90px_120px_minmax(190px,1.2fr)_80px] items-center gap-3 border-b border-white/[0.06] pb-3"
              >
                <Skeleton
                  className="h-4 w-28"
                  label={`Loading theater ${row + 1}`}
                />
                <div className="flex items-center gap-3">
                  <Skeleton
                    className="h-2 flex-1"
                    label={`Loading revenue bar ${row + 1}`}
                  />
                  <Skeleton
                    className="h-3 w-20"
                    label={`Loading revenue ${row + 1}`}
                  />
                </div>
                <Skeleton
                  className="h-3 w-10"
                  label={`Loading tickets ${row + 1}`}
                />
                <Skeleton
                  className="h-3 w-12"
                  label={`Loading occupancy ${row + 1}`}
                />
                <Skeleton
                  className="h-3 w-20"
                  label={`Loading average ticket ${row + 1}`}
                />
                <Skeleton
                  className="h-3 w-full"
                  label={`Loading sales channels ${row + 1}`}
                />
                <Skeleton
                  className="h-3 w-12"
                  label={`Loading comparison ${row + 1}`}
                />
              </div>
            ))}
          </div>
        </div>
      </PanelSkeleton>

      <div className="grid gap-4 xl:grid-cols-2">
        <PanelSkeleton titleWidth="w-36">
          <div className="grid items-center gap-5 sm:grid-cols-[minmax(150px,0.8fr)_minmax(0,1.2fr)]">
            <Skeleton
              className="mx-auto size-40 rounded-full"
              label="Loading payment methods chart"
            />
            <div className="space-y-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton
                  key={index}
                  className="h-4 w-full"
                  label={`Loading payment method ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </PanelSkeleton>
        <PanelSkeleton titleWidth="w-40">
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="grid grid-cols-[90px_minmax(0,1fr)_56px] items-center gap-3"
              >
                <Skeleton
                  className="h-3 w-16"
                  label={`Loading format ${index + 1}`}
                />
                <Skeleton
                  className="h-2 w-full"
                  label={`Loading format revenue bar ${index + 1}`}
                />
                <Skeleton
                  className="h-3 w-14"
                  label={`Loading format revenue ${index + 1}`}
                />
              </div>
            ))}
          </div>
        </PanelSkeleton>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <PanelSkeleton titleWidth="w-48">
          <div className="space-y-4">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton
                  className="h-10 w-7 shrink-0"
                  label={`Loading movie poster ${index + 1}`}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton
                    className="h-3 w-full"
                    label={`Loading movie title ${index + 1}`}
                  />
                  <Skeleton
                    className="h-1 w-4/5"
                    label={`Loading movie revenue ${index + 1}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </PanelSkeleton>
        <PanelSkeleton titleWidth="w-52">
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: 35 }, (_, index) => (
              <Skeleton
                key={index}
                className="h-8 w-full"
                label={`Loading occupancy cell ${index + 1}`}
              />
            ))}
          </div>
        </PanelSkeleton>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <PanelSkeleton titleWidth="w-20">
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton
                  className="h-3 w-10"
                  label={`Loading showtime ${index + 1}`}
                />
                <Skeleton
                  className="h-6 flex-1"
                  label={`Loading showtime details ${index + 1}`}
                />
              </div>
            ))}
          </div>
        </PanelSkeleton>
        <PanelSkeleton titleWidth="w-36">
          <div className="space-y-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton
                key={index}
                className="h-14 w-full"
                label={`Loading operational alert ${index + 1}`}
              />
            ))}
          </div>
        </PanelSkeleton>
      </div>
    </div>
  );
}

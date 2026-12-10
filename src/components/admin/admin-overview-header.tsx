import { Download } from "@/components/ui/icons";
import { overviewRangeOptions } from "@/components/admin/overview-formatters";
import type {
  AdminTheaterFilter,
  OverviewRange,
  TheaterOverview,
} from "@/lib/admin/overview-data";

export type { AdminTheaterFilter } from "@/lib/admin/overview-data";

type AdminOverviewHeaderProps = {
  theaters: TheaterOverview[];
  range: OverviewRange;
  theaterFilter: AdminTheaterFilter;
  theaterScope: string;
  onRangeChange: (range: OverviewRange) => void;
  onTheaterChange: (filter: AdminTheaterFilter) => void;
  onExport: () => void;
  exporting: boolean;
};

export function AdminOverviewHeader({
  theaters,
  range,
  theaterFilter,
  theaterScope,
  onRangeChange,
  onTheaterChange,
  onExport,
  exporting,
}: AdminOverviewHeaderProps) {
  const theaterOptions: { value: AdminTheaterFilter; name: string }[] = [
    { value: "all", name: "All" },
    ...theaters.map((theater) => ({
      value: theater.id,
      name: theater.name,
    })),
  ];

  return (
    <>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-orange-300">
            {theaterScope}
          </p>
          <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
            Overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            aria-label="Timeframe"
            className="flex border border-white/[0.08] bg-[#151311] p-1"
          >
            {overviewRangeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={range === option.value}
                onClick={() => onRangeChange(option.value)}
                className={`min-h-8 px-3 text-[13px] font-medium transition ${
                  range === option.value
                    ? "bg-stone-100 text-[#17120f]"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onExport}
            disabled={exporting}
            aria-busy={exporting}
            className="inline-flex min-h-10 items-center gap-2 border border-white/[0.13] bg-[#151311] px-3 text-[13px] font-medium text-stone-100 transition hover:border-orange-500/60 hover:bg-orange-500/[0.08] disabled:cursor-wait disabled:opacity-60"
          >
            <Download aria-hidden="true" className="size-4" />
            {exporting ? "Exporting CSV..." : "Export CSV"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {theaterOptions.map((theater) => (
          <button
            key={theater.value}
            type="button"
            aria-pressed={theaterFilter === theater.value}
            onClick={() => onTheaterChange(theater.value)}
            className={`inline-flex min-h-8 items-center gap-2 border px-3 text-[13px] transition ${
              theaterFilter === theater.value
                ? "border-white/20 bg-white text-[#17120f]"
                : "border-white/[0.08] bg-[#151311] text-stone-300 hover:border-white/20 hover:text-white"
            }`}
          >
            {theater.value !== "all" && (
              <span
                className="size-2 rounded-full"
                style={{
                  backgroundColor: theaters.find(
                    (item) => item.id === theater.value,
                  )?.color,
                }}
              />
            )}
            {theater.name}
          </button>
        ))}
      </div>
    </>
  );
}

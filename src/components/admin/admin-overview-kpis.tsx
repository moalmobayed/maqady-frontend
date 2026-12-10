import {
  ArrowDownRight,
  ArrowUpRight,
  type LucideIcon,
} from "@/components/ui/icons";

export type OverviewKpi = {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone: "negative" | "positive" | "warning" | "neutral";
};

export function AdminOverviewKpis({ kpis }: { kpis: readonly OverviewKpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {kpis.map(({ label, value, detail, icon: Icon, tone }) => (
        <article
          key={label}
          className="min-w-0 border border-white/[0.07] bg-[#151311] p-3.5 sm:p-4"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.13em] text-stone-400">
            <Icon aria-hidden="true" className="size-3.5 text-orange-300" />
            {label}
          </div>
          <p className="font-admin-display mt-3 truncate text-[1.875rem] font-semibold leading-none tracking-wide text-stone-100 sm:text-[2.125rem]">
            {value}
          </p>
          <p
            className={`mt-2 flex items-center gap-1 text-[12px] leading-4 ${
              tone === "positive"
                ? "text-emerald-300"
                : tone === "warning"
                  ? "text-amber-200"
                    : tone === "negative"
                      ? "text-rose-300"
                      : "text-stone-400"
            }`}
          >
            {tone === "positive" ? (
              <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            ) : tone === "negative" ? (
              <ArrowDownRight aria-hidden="true" className="size-3.5 shrink-0" />
            ) : null}
            <span className="truncate">{detail}</span>
          </p>
        </article>
      ))}
    </div>
  );
}

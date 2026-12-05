import { AdminPanel } from "@/components/admin/admin-panel";
import { formatCompactEgp } from "@/components/admin/overview-formatters";
import type { AdminOverviewData } from "@/lib/admin/overview-data";

type RevenueFormat = AdminOverviewData["formats"][number];

export function AdminRevenueFormatPanel({
  formats,
}: {
  formats: RevenueFormat[];
}) {
  const maxRevenue = Math.max(0, ...formats.map((format) => format.revenue));

  return (
    <AdminPanel title="Revenue by format">
      <ul className="space-y-3.5">
        {formats.map((format, index) => (
          <li
            key={format.name}
            className="grid grid-cols-[90px_minmax(0,1fr)_auto] items-center gap-3 text-xs"
          >
            <span className="truncate text-stone-300">{format.name}</span>
            <span className="h-2 bg-white/[0.06]">
              <span
                className={`block h-full ${
                  index === 0 ? "bg-orange-500" : "bg-orange-500/70"
                }`}
                style={{
                  width: `${maxRevenue ? (format.revenue / maxRevenue) * 100 : 0}%`,
                }}
              />
            </span>
            <span className="text-right tabular-nums text-stone-200">
              {formatCompactEgp(format.revenue)}
            </span>
          </li>
        ))}
      </ul>
    </AdminPanel>
  );
}

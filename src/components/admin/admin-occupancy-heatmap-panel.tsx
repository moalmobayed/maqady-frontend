import { AdminPanel } from "@/components/admin/admin-panel";
import type { AdminOverviewData } from "@/lib/admin/overview-data";

type Occupancy = AdminOverviewData["occupancy"];

export function AdminOccupancyHeatmapPanel({
  occupancy,
}: {
  occupancy: Occupancy;
}) {
  return (
    <AdminPanel
      title="Occupancy by day and time"
      aside={<span className="text-xs text-stone-300">% of seats sold</span>}
    >
      <div className="overflow-x-auto">
        <div className="min-w-[420px]">
          <div className="grid grid-cols-[36px_repeat(5,minmax(0,1fr))] gap-1.5">
            <span />
            {occupancy.slots.map((slot) => (
              <span
                key={slot}
                className="pb-1 text-center text-[11px] text-stone-300"
              >
                {slot}
              </span>
            ))}
            {occupancy.days.map((day, rowIndex) => (
              <div key={day} className="contents">
                <span className="flex items-center text-[11px] text-stone-300">
                  {day}
                </span>
                {occupancy.values[rowIndex].map((value, colIndex) => (
                  <span
                    key={`${day}-${occupancy.slots[colIndex]}`}
                    className="flex min-h-8 items-center justify-center text-[11px] tabular-nums text-stone-100"
                    style={{
                      backgroundColor:
                        value === null
                          ? "#211d1a"
                          : `rgba(242, 106, 36, ${0.14 + (value / 100) * 0.78})`,
                    }}
                    title={`${day} ${occupancy.slots[colIndex]} · ${value === null ? "No data" : `${Math.round(value)}%`}`}
                  >
                    {value === null ? "—" : Math.round(value)}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminPanel>
  );
}

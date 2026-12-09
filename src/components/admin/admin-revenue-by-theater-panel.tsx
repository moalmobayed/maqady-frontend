import { AdminPanel } from "@/components/admin/admin-panel";
import {
  formatEgp,
  formatPercent,
  formatPercentChange,
} from "@/components/admin/overview-formatters";
import type {
  AdminTheaterFilter,
  TheaterOverview,
} from "@/lib/admin/overview-data";

type AdminRevenueByTheaterPanelProps = {
  theaters: TheaterOverview[];
  theaterFilter: AdminTheaterFilter;
  onSelectTheater: (theaterId: number) => void;
};

export function AdminRevenueByTheaterPanel({
  theaters,
  theaterFilter,
  onSelectTheater,
}: AdminRevenueByTheaterPanelProps) {
  const maxRevenue = Math.max(0, ...theaters.map((theater) => theater.revenue));

  return (
    <AdminPanel
      title="Revenue by theater"
      aside={
        <span className="hidden text-xs text-stone-300 sm:block">
          Click a theater to drill down
        </span>
      }
    >
      {theaters.length === 0 ? (
        <p className="text-sm text-stone-400">
          No theater revenue data for this period.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-data-table w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-[0.13em] text-stone-400">
                <th scope="col" className="px-3 pb-3">
                  Theater
                </th>
                <th scope="col" className="px-3 pb-3">
                  Revenue
                </th>
                <th scope="col" className="px-3 pb-3 text-right">
                  Tickets
                </th>
                <th scope="col" className="px-3 pb-3 text-right">
                  Occupancy
                </th>
                <th scope="col" className="px-3 pb-3 text-right">
                  Avg ticket
                </th>
                <th scope="col" className="px-3 pb-3">
                  Online / at cinema
                </th>
                <th scope="col" className="px-3 pb-3 text-right">
                  Vs prev
                </th>
              </tr>
            </thead>
            <tbody>
              {theaters.map((theater) => {
                const revenueWidth = maxRevenue
                  ? Math.min((theater.revenue / maxRevenue) * 100, 100)
                  : 0;
                const isSelected = theaterFilter === theater.id;
                const changeClass =
                  theater.change === null || theater.change === 0
                    ? "text-stone-400"
                    : theater.change > 0
                      ? "text-emerald-300"
                      : "text-rose-300";

                return (
                  <tr
                    key={theater.id}
                    className={`border-b border-white/[0.06] transition-colors ${
                      isSelected ? "bg-white/[0.035]" : "hover:bg-white/[0.025]"
                    }`}
                  >
                    <th scope="row" className="px-3 py-4 font-medium">
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectTheater(theater.id)}
                        className="inline-flex min-h-8 items-center gap-2.5 text-left text-stone-100 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400"
                      >
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0"
                          style={{ backgroundColor: theater.color }}
                        />
                        <span className="whitespace-nowrap">{theater.name}</span>
                      </button>
                    </th>
                    <td className="px-3 py-4">
                      <div className="grid grid-cols-[minmax(70px,1fr)_auto] items-center gap-3">
                        <span className="h-2 bg-white/[0.08]">
                          <span
                            className="block h-full"
                            style={{
                              width: `${revenueWidth}%`,
                              backgroundColor: theater.color,
                            }}
                          />
                        </span>
                        <span className="whitespace-nowrap text-sm tabular-nums text-stone-100">
                          {formatEgp(theater.revenue)}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-4 text-right text-sm tabular-nums text-stone-200">
                      {new Intl.NumberFormat("en-US").format(theater.tickets)}
                    </td>
                    <td className="px-3 py-4 text-right text-sm tabular-nums text-stone-200">
                      {formatPercent(theater.occupancy)}
                    </td>
                    <td className="px-3 py-4 text-right text-sm tabular-nums text-stone-200">
                      {theater.averageTicket === null
                        ? "—"
                        : formatEgp(theater.averageTicket)}
                    </td>
                    <td className="px-3 py-4">
                      <div className="grid grid-cols-[minmax(56px,1fr)_auto] items-center gap-2.5">
                        <span
                          className="flex h-2 overflow-hidden bg-white/[0.06]"
                          aria-hidden="true"
                        >
                          <span
                            className="h-full bg-stone-100"
                            style={{
                              width: `${Math.min(theater.onlineShare, 100)}%`,
                            }}
                          />
                          <span
                            className="h-full bg-amber-400"
                            style={{
                              width: `${Math.min(theater.paidAtCinemaShare, 100)}%`,
                            }}
                          />
                        </span>
                        <span className="whitespace-nowrap text-xs tabular-nums text-stone-300">
                          {formatPercent(theater.onlineShare)} /{" "}
                          {formatPercent(theater.paidAtCinemaShare)}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`px-3 py-4 text-right text-sm tabular-nums ${changeClass}`}
                    >
                      {formatPercentChange(theater.change)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminPanel>
  );
}

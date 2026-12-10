import Link from "next/link";
import { AdminPanel } from "@/components/admin/admin-panel";
import type { AdminOverviewData } from "@/lib/admin/overview-data";

type TonightShowtime = AdminOverviewData["tonight"][number];
type AdminAlert = AdminOverviewData["alerts"][number];

type AdminOperationsPanelsProps = {
  tonight: TonightShowtime[];
  alerts: AdminAlert[];
};

export function AdminOperationsPanels({
  tonight,
  alerts,
}: AdminOperationsPanelsProps) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <AdminPanel
        title="Tonight"
        aside={
          <Link
            href="/admin/showtimes"
            className="text-xs font-medium text-orange-300 transition hover:text-orange-200"
          >
            Open schedule
          </Link>
        }
      >
        {tonight.length === 0 ? (
          <p className="text-sm text-stone-400">No upcoming showtimes today.</p>
        ) : (
          <ul className="space-y-3">
            {tonight.map((showtime) => (
              <li
                key={`${showtime.time}-${showtime.movie}-${showtime.theater}-${showtime.hall}`}
                className="grid grid-cols-[42px_minmax(0,1fr)_38px] items-center gap-3"
              >
                <span className="font-mono text-xs text-stone-300">
                  {showtime.time}
                </span>
                <div className="min-w-0">
                  <div className="mb-1.5 truncate text-xs text-stone-100">
                    {showtime.movie}
                    <span className="text-stone-400">
                      {" · "}{showtime.theater} {showtime.hall}
                    </span>
                  </div>
                  <div className="h-1 bg-white/[0.06]">
                    <div
                      className={`h-full ${
                        showtime.sold >= 80
                          ? "bg-orange-500"
                          : "bg-stone-400/80"
                      }`}
                      style={{ width: `${showtime.sold}%` }}
                    />
                  </div>
                </div>
                <span className="text-right font-mono text-[11px] text-stone-300">
                  {showtime.sold}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </AdminPanel>

      <AdminPanel title="Needs attention">
        {alerts.length === 0 ? (
          <p className="text-sm text-stone-400">No operational alerts.</p>
        ) : (
          <ul className="space-y-2.5">
            {alerts.map((alert) => (
              <li
                key={alert.key}
                className={`border-l-2 px-3 py-2 ${
                  alert.tone === "warning"
                    ? "border-amber-400 bg-amber-400/[0.06]"
                    : alert.tone === "danger"
                      ? "border-rose-500 bg-rose-500/[0.05]"
                      : alert.tone === "info"
                        ? "border-sky-400 bg-sky-400/[0.05]"
                        : "border-stone-600 bg-white/[0.025]"
                }`}
              >
                <p className="text-xs font-medium text-stone-100">
                  {alert.title}
                </p>
                <p className="mt-1 text-[11px] leading-4 text-stone-300">
                  {alert.detail}
                </p>
              </li>
            ))}
          </ul>
        )}
      </AdminPanel>
    </div>
  );
}

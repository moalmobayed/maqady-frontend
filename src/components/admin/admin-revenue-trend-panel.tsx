import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AdminPanel } from "@/components/admin/admin-panel";
import type {
  OverviewRange,
  RevenueTrendPoint,
  TheaterOption,
} from "@/lib/admin/overview-data";

type AdminRevenueTrendPanelProps = {
  range: OverviewRange;
  theaters: TheaterOption[];
  trend: RevenueTrendPoint[];
};

export function AdminRevenueTrendPanel({
  range,
  theaters,
  trend,
}: AdminRevenueTrendPanelProps) {
  const rangeTitle =
    range === "today"
      ? "Today"
      : range === "7-days"
        ? "Last 7 days"
        : "Last 30 days";
  const chartData = trend.map((point) => ({
    date: point.date,
    ...point.values,
  }));

  return (
    <AdminPanel title={`Revenue · ${rangeTitle}`}>
      {theaters.length > 0 && (
        <ul
          aria-label="Cinemas"
          className="mb-4 flex flex-wrap gap-x-4 gap-y-2"
        >
          {theaters.map((theater) => (
            <li
              key={theater.key}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-stone-300"
            >
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: theater.color }}
              />
              {theater.name}
            </li>
          ))}
        </ul>
      )}
      <div className="h-[220px] w-full sm:h-[260px]">
        {chartData.length === 0 || theaters.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-stone-400">
            No revenue trend data for this period.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            >
              <CartesianGrid
                stroke="#292522"
                strokeDasharray="2 4"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tick={{ fill: "#8a837d", fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: "#292522" }}
                minTickGap={28}
              />
              <YAxis
                tick={{ fill: "#8a837d", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) => `${value}K`}
                width={48}
              />
              <Tooltip
                contentStyle={{
                  background: "#211d1a",
                  border: "1px solid #39322d",
                  borderRadius: 0,
                  fontSize: 13,
                }}
                labelStyle={{ color: "#e7e5e4", marginBottom: 4 }}
                formatter={(value, name) => [`EGP ${value}K`, String(name)]}
              />
              {theaters.map((theater) => (
                <Line
                  key={theater.id}
                  type="monotone"
                  dataKey={String(theater.id)}
                  name={theater.name}
                  stroke={theater.color}
                  strokeWidth={1.8}
                  dot={false}
                  activeDot={{ r: 3, strokeWidth: 0 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </AdminPanel>
  );
}

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { AdminPanel } from "@/components/admin/admin-panel";
import {
  formatCompactEgp,
  formatEgp,
  formatPercent,
} from "@/components/admin/overview-formatters";
import type { AdminOverviewData } from "@/lib/admin/overview-data";

type PaymentMethod = AdminOverviewData["paymentMethods"][number];

type AdminPaymentMethodsPanelProps = {
  methods: PaymentMethod[];
  totalRevenue: number;
};

export function AdminPaymentMethodsPanel({
  methods,
  totalRevenue,
}: AdminPaymentMethodsPanelProps) {
  return (
    <AdminPanel
      title="Payment methods"
      aside={
        <span className="text-xs text-stone-300">
          {formatCompactEgp(totalRevenue)} total
        </span>
      }
    >
      <div className="grid items-center gap-5 sm:grid-cols-[minmax(150px,0.8fr)_minmax(0,1.2fr)]">
        <div className="relative mx-auto h-[170px] w-full max-w-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={methods}
                dataKey="amount"
                nameKey="name"
                innerRadius="62%"
                outerRadius="88%"
                paddingAngle={2}
                stroke="none"
              >
                {methods.map((method) => (
                  <Cell key={method.name} fill={method.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "#211d1a",
                  border: "1px solid #39322d",
                  borderRadius: 0,
                  fontSize: 13,
                }}
                formatter={(value) => [formatEgp(Number(value)), "Revenue"]}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-admin-display text-[21px] font-semibold leading-none text-stone-100">
              {formatCompactEgp(totalRevenue).replace("EGP ", "")}
            </span>
            <span className="mt-1 whitespace-nowrap text-center text-[9px] uppercase leading-none tracking-[0.12em] text-stone-300">
              total revenue
            </span>
          </div>
        </div>
        <ul className="space-y-3">
          {methods.map((method) => (
            <li
              key={method.name}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-xs"
            >
              <span className="inline-flex min-w-0 items-center gap-2 text-stone-300">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: method.color }}
                />
                <span className="truncate">{method.name}</span>
              </span>
              <span className="whitespace-nowrap text-right text-stone-100">
                {formatPercent(method.share)} · {formatCompactEgp(method.amount)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </AdminPanel>
  );
}

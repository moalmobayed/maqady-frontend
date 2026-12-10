"use client";

import {
  Building2,
  CircleAlert,
  CreditCard,
  RotateCw,
  Wallet,
} from "@/components/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AdminPanel } from "@/components/admin/admin-panel";
import { AdminPaymentDetailDrawer } from "@/components/admin/payments/admin-payment-detail-drawer";
import { adminPaymentColumns } from "@/components/admin/payments/admin-payment-table";
import {
  DataTable,
  ExportMenu,
  useTableQuery,
  type SelectOption,
  type TableFilter,
} from "@/components/ui/data-table";
import {
  formatPaymentAmount,
  formatPaymentDateOnly,
  formatPaymentLabel,
  formatPaymentRate,
} from "@/components/admin/payments/payment-formatters";
import {
  adminPaymentKeys,
  fetchAdminPaymentsTablePage,
  useAdminPaymentsSummary,
} from "@/lib/admin/payments/queries";
import { theatersApi } from "@/lib/admin/theaters/api";
import type {
  AdminPayment,
  AdminPaymentsSummary,
} from "@/lib/admin/payments/types";

const reconciliationColumns = [
  "Theater",
  "Online",
  "Cash",
  "Card terminal",
  "Refunds",
  "Net",
] as const;

function AdminPaymentsError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl border border-rose-400/20 bg-rose-400/[0.05] p-6 text-center">
      <p role="alert" className="text-sm text-rose-200">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex min-h-9 items-center gap-2 border border-white/15 px-4 py-2 text-sm text-stone-100 hover:border-white/30"
      >
        <RotateCw aria-hidden="true" className="size-3.5" />
        Try again
      </button>
    </div>
  );
}

function ReconciliationPanel({
  summary,
}: {
  summary: AdminPaymentsSummary;
}) {
  const { reconciliation } = summary;
  const isConsistent =
    reconciliation.consistent &&
    reconciliation.mismatches.length === 0 &&
    !reconciliation.truncated;
  const providerStatus =
    reconciliation.provider.checkedCount === 0
      ? "No provider records checked"
      : reconciliation.provider.matched
        ? "Provider totals matched"
        : "Provider totals did not match";

  return (
    <AdminPanel
      title="Reconciliation by theater"
      aside={
        <span
          className={`text-[10px] ${isConsistent ? "text-emerald-300" : "text-amber-200"}`}
        >
          {isConsistent ? "Consistent" : "Review reconciliation"}
        </span>
      }
    >
      <div className="overflow-x-auto">
        <table className="admin-data-table w-full min-w-[790px] text-left">
          <thead>
            <tr className="border-b border-white/[0.08] text-[10px] font-medium uppercase tracking-[0.12em] text-stone-400">
              {reconciliationColumns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-2 pb-3 first:pl-0 last:pr-0"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reconciliation.byTheater.length ? (
              reconciliation.byTheater.map((row) => (
                <tr
                  key={row.theater.id}
                  className="border-b border-white/[0.06] text-xs text-stone-300 last:border-b-0"
                >
                  <th
                    scope="row"
                    className="whitespace-nowrap px-2 py-3.5 text-left font-medium text-stone-100 first:pl-0"
                  >
                    {row.theater.name}
                  </th>
                  <td className="whitespace-nowrap px-2 py-3.5 tabular-nums">
                    {formatPaymentAmount(row.online)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3.5 tabular-nums">
                    {formatPaymentAmount(row.cash)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3.5 tabular-nums">
                    {formatPaymentAmount(row.cardTerminal)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3.5 tabular-nums text-amber-200">
                    {formatPaymentAmount(row.refunds)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3.5 tabular-nums text-stone-100 last:pr-0">
                    {formatPaymentAmount(row.net)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={reconciliationColumns.length}
                  className="px-2 py-7 text-center text-xs text-stone-400"
                >
                  No theater reconciliation rows were returned for this period.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-white/[0.12] text-xs font-medium text-stone-100">
              <th scope="row" className="px-2 pt-3 text-left first:pl-0">
                All theaters
              </th>
              <td className="whitespace-nowrap px-2 pt-3 tabular-nums">
                {formatPaymentAmount(reconciliation.totals.online)}
              </td>
              <td className="whitespace-nowrap px-2 pt-3 tabular-nums">
                {formatPaymentAmount(reconciliation.totals.cash)}
              </td>
              <td className="whitespace-nowrap px-2 pt-3 tabular-nums">
                {formatPaymentAmount(reconciliation.totals.cardTerminal)}
              </td>
              <td className="whitespace-nowrap px-2 pt-3 tabular-nums text-amber-200">
                {formatPaymentAmount(reconciliation.totals.refunds)}
              </td>
              <td className="whitespace-nowrap px-2 pt-3 tabular-nums last:pr-0">
                {formatPaymentAmount(reconciliation.totals.net)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-[11px] text-stone-400">
        <p>
          {providerStatus}
          {reconciliation.provider.checkedCount > 0
            ? ` · ${reconciliation.provider.checkedCount.toLocaleString("en-GB")} checked`
            : ""}
        </p>
        {reconciliation.provider.checkedCount > 0 && (
          <p>
            Ledger {formatPaymentAmount(reconciliation.provider.ledgerSucceeded)}
            {" · "}
            Provider{" "}
            {formatPaymentAmount(reconciliation.provider.providerSucceeded)}
          </p>
        )}
      </div>

      {!isConsistent && (
        <p
          role="alert"
          className="mt-3 border border-amber-400/20 bg-amber-400/[0.05] px-3 py-2 text-xs leading-5 text-amber-100"
        >
          Reconciliation needs review
          {reconciliation.mismatches.length > 0
            ? `: ${reconciliation.mismatches.length} mismatch${reconciliation.mismatches.length === 1 ? "" : "es"} reported`
            : ""}
          {reconciliation.truncated ? ". Results are truncated." : "."}
        </p>
      )}
    </AdminPanel>
  );
}

const PAYMENT_SORTS: SelectOption[] = [
  { value: "occurredAt", label: "Time" },
  { value: "amount", label: "Amount" },
];

const options = (values: readonly string[]): SelectOption[] =>
  values.map((value) => ({ value, label: formatPaymentLabel(value) }));

const BASE_PAYMENT_FILTERS: TableFilter[] = [
  { id: "kind", label: "Kind", allLabel: "Charges and refunds", options: options(["charge", "refund"]) },
  { id: "method", label: "Method", allLabel: "All methods", options: options(["card", "wallet", "cash", "card_terminal"]) },
  { id: "channel", label: "Channel", allLabel: "Any channel", options: options(["online", "counter"]) },
  { id: "status", label: "Status", allLabel: "Any status", options: options(["succeeded", "pending", "failed", "refunded"]) },
];

export function AdminPayments() {
  const table = useTableQuery({
    queryKey: adminPaymentKeys.table,
    fetchPage: fetchAdminPaymentsTablePage,
    initial: { sort: "occurredAt", order: "desc" },
  });
  const summaryQuery = useAdminPaymentsSummary();
  const theatersQuery = useQuery({ queryKey: ["admin", "theaters"], queryFn: theatersApi.list });
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(
    null,
  );
  const columns = useMemo(() => adminPaymentColumns(setSelectedPayment), []);
  const filters = useMemo<TableFilter[]>(
    () =>
      theatersQuery.data?.length
        ? [
            ...BASE_PAYMENT_FILTERS,
            {
              id: "theaterId",
              label: "Theater",
              allLabel: "All theaters",
              options: theatersQuery.data.map((theater) => ({ value: String(theater.id), label: theater.name })),
            },
          ]
        : BASE_PAYMENT_FILTERS,
    [theatersQuery.data],
  );

  const summary = summaryQuery.data;
  const summaryCards = summary
    ? [
        {
          label: "Collected online",
          value: formatPaymentAmount(summary.kpis.collectedOnline),
          detail: "For the selected period",
          icon: CreditCard,
        },
        {
          label: "Collected at counters",
          value: formatPaymentAmount(summary.kpis.collectedAtCounters),
          detail: "For the selected period",
          icon: Building2,
        },
        {
          label: "Net collected",
          value: formatPaymentAmount(summary.totals.net),
          detail: `${summary.totals.chargeCount.toLocaleString("en-GB")} charges`,
          icon: Wallet,
        },
        {
          label: "Refunds",
          value: formatPaymentAmount(summary.kpis.refunds),
          detail: `${formatPaymentRate(summary.kpis.refundRate)} of gross`,
          icon: RotateCw,
        },
        {
          label: "Failed today",
          value: summary.kpis.failedToday.toLocaleString("en-GB"),
          detail: "Based on Cairo cinema date",
          icon: CircleAlert,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
            Operations <span className="text-stone-500">·</span>{" "}
            <span className="text-stone-400">
              {summary
                ? `${formatPaymentDateOnly(summary.period.dateFrom)} – ${formatPaymentDateOnly(summary.period.dateTo)}`
                : "Payment activity"}
            </span>
          </p>
          <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
            Payments
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-stone-400 sm:text-sm">
            Provider-reported transactions and statuses from the payment
            service.
          </p>
        </div>
      </header>

      {summaryQuery.isPending ? (
        <section
          aria-busy="true"
          aria-label="Loading payment summaries"
          className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5"
        >
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="h-[104px] animate-pulse border border-white/[0.07] bg-[#151311]" />
          ))}
        </section>
      ) : summary ? (
        <>
          <section
            aria-label="Payment summaries"
            className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5"
          >
            {summaryCards.map(({ label, value, detail, icon: Icon }) => (
              <article
                key={label}
                className="min-w-0 border border-white/[0.07] bg-[#151311] p-4"
              >
                <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em] text-stone-400">
                  <Icon
                    aria-hidden="true"
                    className="size-3.5 text-orange-300"
                  />
                  <h2>{label}</h2>
                </div>
                <p className="font-admin-display mt-2 text-3xl font-semibold leading-none tabular-nums text-stone-100">
                  {value}
                </p>
                <p className="mt-2 text-[10px] leading-4 text-stone-500">
                  {detail}
                </p>
              </article>
            ))}
          </section>

          <ReconciliationPanel summary={summary} />
        </>
      ) : (
        <AdminPaymentsError
          message={
            summaryQuery.error instanceof Error
              ? summaryQuery.error.message
              : "We couldn't load payment summaries. Please try again."
          }
          onRetry={() => void summaryQuery.refetch()}
        />
      )}

      <DataTable
        caption="Payment transactions"
        storageKey="admin-payments"
        columns={columns}
        rows={table.rows}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={table.setState}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        getRowId={(payment) => String(payment.id)}
        emptyMessage={
          Object.values(table.requestState.filters).some(Boolean)
            ? "No transactions match these filters."
            : "The payment service returned no transactions."
        }
        toolbar={{
          filters,
          sortOptions: PAYMENT_SORTS,
          actions: (
            <ExportMenu
              path="exports/payments.csv"
              params={table.requestState.filters}
              fallbackFileName="maqady-payments.csv"
              periodNote="payment date"
            />
          ),
        }}
      />

      <AdminPaymentDetailDrawer
        payment={selectedPayment}
        onClose={() => setSelectedPayment(null)}
      />
    </div>
  );
}

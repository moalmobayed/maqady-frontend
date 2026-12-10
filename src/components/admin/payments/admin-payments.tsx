"use client";

import {
  AlertCircle,
  Building2,
  CircleAlert,
  CreditCard,
  Download,
  LoaderCircle,
  RotateCw,
  Wallet,
} from "@/components/ui/icons";
import { useMemo, useState } from "react";
import { AdminPanel } from "@/components/admin/admin-panel";
import { AdminPaymentDetailDrawer } from "@/components/admin/payments/admin-payment-detail-drawer";
import { AdminPaymentsSkeleton } from "@/components/admin/payments/admin-payments-skeleton";
import { AdminPaymentTable } from "@/components/admin/payments/admin-payment-table";
import {
  formatPaymentAmount,
  formatPaymentDateOnly,
  formatPaymentLabel,
  formatPaymentRate,
} from "@/components/admin/payments/payment-formatters";
import {
  useAdminPaymentsInfinite,
  useAdminPaymentsSummary,
} from "@/lib/admin/payments/queries";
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

export function AdminPayments() {
  const query = useAdminPaymentsInfinite();
  const summaryQuery = useAdminPaymentsSummary();
  const [methodFilter, setMethodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(
    null,
  );
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const payments = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const methods = useMemo(
    () => [...new Set(payments.map((payment) => payment.method))].sort(),
    [payments],
  );
  const statuses = useMemo(
    () => [...new Set(payments.map((payment) => payment.status))].sort(),
    [payments],
  );
  const filteredPayments = useMemo(
    () =>
      payments.filter(
        (payment) =>
          (methodFilter === "all" || payment.method === methodFilter) &&
          (statusFilter === "all" || payment.status === statusFilter),
      ),
    [methodFilter, payments, statusFilter],
  );

  async function exportPayments() {
    if (exporting) return;
    setExporting(true);
    setExportError(null);

    try {
      const response = await fetch("/api/admin/exports/payments.csv", {
        cache: "no-store",
        headers: { accept: "text/csv, application/json" },
      });

      if (!response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch (error) {
          console.error("Payment export error response was unreadable:", error);
          payload = null;
        }

        const message =
          typeof payload === "object" &&
          payload !== null &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : `The payment export failed (HTTP ${response.status}). Please try again.`;
        throw new Error(message);
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("csv")) {
        console.error("Payment export route returned a non-CSV response:", {
          contentType,
        });
        throw new Error("The payment export service returned an invalid CSV file.");
      }

      const objectUrl = URL.createObjectURL(await response.blob());
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = "maqady-payments.csv";
      document.body.append(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "We couldn't export payments. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  }

  if (query.isPending || summaryQuery.isPending) {
    return <AdminPaymentsSkeleton />;
  }

  if (!query.data) {
    return (
      <AdminPaymentsError
        message={
          query.error instanceof Error
            ? query.error.message
            : "We couldn't load payments. Please try again."
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  const total = query.data.pages[0]?.total ?? 0;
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

        <button
          type="button"
          disabled={exporting}
          aria-busy={exporting}
          onClick={() => void exportPayments()}
          className="inline-flex min-h-10 items-center justify-center gap-2 self-start border border-white/[0.13] bg-[#151311] px-3 text-xs font-medium text-stone-100 transition hover:border-orange-500/60 hover:bg-orange-500/[0.08] disabled:cursor-wait disabled:opacity-60 sm:self-auto"
        >
          {exporting ? (
            <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
          ) : (
            <Download aria-hidden="true" className="size-3.5" />
          )}
          {exporting ? "Exporting CSV..." : "Export for accounting"}
        </button>
      </header>

      {exportError && (
        <p
          role="alert"
          className="border border-rose-400/20 bg-rose-400/[0.05] px-4 py-3 text-sm text-rose-200"
        >
          {exportError}
        </p>
      )}

      {summary ? (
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

      <section className="min-w-0 border border-white/[0.07] bg-[#151311]">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3">
          <div
            role="group"
            aria-label="Filter by payment method"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={methodFilter === "all"}
              onClick={() => setMethodFilter("all")}
              className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-[11px] ${
                methodFilter === "all"
                  ? "border-stone-100 bg-stone-100 font-semibold text-[#100e0d]"
                  : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              All methods
            </button>
            {methods.map((method) => {
              const isSelected = methodFilter === method;
              return (
                <button
                  key={method}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setMethodFilter(method)}
                  className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-[11px] ${
                    isSelected
                      ? "border-stone-100 bg-stone-100 font-semibold text-[#100e0d]"
                      : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {formatPaymentLabel(method)}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter by payment status"
            className="flex flex-wrap items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-[11px] ${
                statusFilter === "all"
                  ? "border-stone-100 bg-stone-100 font-semibold text-[#100e0d]"
                  : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              Any status
            </button>
            {statuses.map((status) => {
              const isSelected = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-[11px] ${
                    isSelected
                      ? "border-stone-100 bg-stone-100 font-semibold text-[#100e0d]"
                      : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {formatPaymentLabel(status)}
                </button>
              );
            })}
          </div>
        </div>

        {filteredPayments.length ? (
          <AdminPaymentTable
            payments={filteredPayments}
            onViewPayment={setSelectedPayment}
          />
        ) : (
          <p className="px-4 py-10 text-center text-sm text-stone-400">
            {payments.length
              ? "No loaded transactions match these filters."
              : "The payment service returned no transactions."}
          </p>
        )}

        {query.isFetchNextPageError && (
          <div
            role="alert"
            className="m-4 flex flex-wrap items-center justify-between gap-3 border border-rose-400/20 bg-rose-400/[0.05] p-3"
          >
            <p className="flex items-center gap-2 text-sm text-rose-200">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
              {query.error instanceof Error
                ? query.error.message
                : "We couldn't load more payments."}
            </p>
            <button
              type="button"
              onClick={() => void query.fetchNextPage()}
              className="inline-flex min-h-8 items-center gap-2 border border-white/[0.14] px-3 text-xs text-stone-200 hover:border-white/30"
            >
              <RotateCw aria-hidden="true" className="size-3" />
              Retry
            </button>
          </div>
        )}
      </section>

      <footer className="mt-3 flex flex-col gap-3 text-[11px] text-stone-400 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite">
          Showing {filteredPayments.length.toLocaleString("en-GB")} of{" "}
          {payments.length.toLocaleString("en-GB")} loaded transactions ·{" "}
          {total.toLocaleString("en-GB")} total
        </p>
        {query.hasNextPage && (
          <button
            type="button"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
            className="inline-flex min-h-9 items-center justify-center gap-2 self-end border border-white/[0.14] px-3 text-xs text-stone-200 hover:border-white/30 hover:text-white disabled:cursor-wait disabled:opacity-60 sm:self-auto"
          >
            {query.isFetchingNextPage ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-3.5 animate-spin"
              />
            ) : null}
            {query.isFetchingNextPage ? "Loading payments" : "Load more"}
          </button>
        )}
      </footer>

      <AdminPaymentDetailDrawer
        payment={selectedPayment}
        onClose={() => setSelectedPayment(null)}
      />
    </div>
  );
}

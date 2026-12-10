import type { ColumnDef } from "@tanstack/react-table";
import { Eye } from "@/components/ui/icons";
import type { AdminPayment } from "@/lib/admin/payments/types";
import {
  formatPaymentAmount,
  formatPaymentLabel,
  formatPaymentTime,
  paymentStatusStyle,
} from "./payment-formatters";

/** The Payments table's columns, for DataTable; `onViewPayment` opens the detail drawer. */
export function adminPaymentColumns(
  onViewPayment: (payment: AdminPayment) => void,
): ColumnDef<AdminPayment>[] {
  return [
    {
      id: "time",
      header: "Time",
      meta: { sortKey: "occurredAt", className: "whitespace-nowrap font-mono text-[11px] text-stone-400" },
      cell: ({ row }) => formatPaymentTime(row.original.occurredAt),
    },
    {
      id: "booking",
      header: "Booking",
      meta: { alwaysVisible: true, className: "whitespace-nowrap" },
      cell: ({ row: { original: payment } }) => (
        <button
          type="button"
          aria-label={`View payment ${payment.id} for booking ${payment.booking.reference}`}
          onClick={() => onViewPayment(payment)}
          className="font-mono text-[11px] font-medium text-orange-300 hover:text-orange-200"
        >
          {payment.booking.reference}
        </button>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      meta: { className: "max-w-[170px] truncate" },
      cell: ({ row }) => row.original.booking.contactName || "—",
    },
    {
      id: "method",
      header: "Method",
      meta: { className: "whitespace-nowrap" },
      cell: ({ row }) => formatPaymentLabel(row.original.method),
    },
    {
      id: "status",
      header: "Status",
      meta: { className: "whitespace-nowrap" },
      cell: ({ row }) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium ${paymentStatusStyle(row.original.status)}`}
        >
          <span aria-hidden="true" className="size-1 rounded-full bg-current" />
          {formatPaymentLabel(row.original.status)}
        </span>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      meta: {
        sortKey: "amount",
        className: "whitespace-nowrap text-right font-mono text-[11px] tabular-nums text-stone-100",
      },
      cell: ({ row }) => formatPaymentAmount(row.original.amount),
    },
    {
      id: "theater",
      header: "Theater",
      meta: { className: "max-w-[170px] truncate" },
      cell: ({ row }) => row.original.theater.name,
    },
    {
      id: "reference",
      header: "Reference",
      meta: { className: "max-w-[160px] truncate font-mono text-[11px] text-stone-400" },
      cell: ({ row }) => row.original.receiptReference ?? "—",
    },
    {
      id: "details",
      header: "Details",
      meta: { alwaysVisible: true, className: "text-right" },
      cell: ({ row: { original: payment } }) => (
        <button
          type="button"
          aria-label={`View details for payment ${payment.id}`}
          onClick={() => onViewPayment(payment)}
          className="inline-flex size-8 items-center justify-center border border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30 hover:text-white"
        >
          <Eye aria-hidden="true" className="size-4" />
        </button>
      ),
    },
  ];
}

import { Eye } from "@/components/ui/icons";
import type { AdminPayment } from "@/lib/admin/payments/types";
import {
  formatPaymentAmount,
  formatPaymentLabel,
  formatPaymentTime,
  paymentStatusStyle,
} from "./payment-formatters";

export function AdminPaymentTable({
  payments,
  onViewPayment,
}: {
  payments: readonly AdminPayment[];
  onViewPayment: (payment: AdminPayment) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="admin-data-table w-full min-w-[980px] text-left">
        <thead>
          <tr className="border-b border-white/[0.08] bg-[#100e0d] text-[10px] font-medium uppercase tracking-[0.13em] text-stone-400">
            <th scope="col" className="px-3 py-3 font-medium">
              Time
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Booking
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Customer
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Method
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-3 py-3 text-right font-medium">
              Amount
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Theater
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Reference
            </th>
            <th scope="col" className="px-3 py-3 text-right font-medium">
              Details
            </th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr
              key={payment.id}
              className="border-b border-white/[0.06] text-xs text-stone-300 last:border-b-0 hover:bg-white/[0.025]"
            >
              <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11px] text-stone-400">
                {formatPaymentTime(payment.occurredAt)}
              </td>
              <td className="whitespace-nowrap px-3 py-3.5">
                <button
                  type="button"
                  aria-label={`View payment ${payment.id} for booking ${payment.booking.reference}`}
                  onClick={() => onViewPayment(payment)}
                  className="font-mono text-[11px] font-medium text-orange-300 hover:text-orange-200"
                >
                  {payment.booking.reference}
                </button>
              </td>
              <td className="max-w-[170px] truncate px-3 py-3.5 text-stone-200">
                {payment.booking.contactName || "—"}
              </td>
              <td className="whitespace-nowrap px-3 py-3.5 text-stone-200">
                {formatPaymentLabel(payment.method)}
              </td>
              <td className="whitespace-nowrap px-3 py-3.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium ${paymentStatusStyle(payment.status)}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-1 rounded-full bg-current"
                  />
                  {formatPaymentLabel(payment.status)}
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-3.5 text-right font-mono text-[11px] tabular-nums text-stone-100">
                {formatPaymentAmount(payment.amount)}
              </td>
              <td className="max-w-[170px] truncate px-3 py-3.5 text-stone-300">
                {payment.theater.name}
              </td>
              <td className="max-w-[160px] truncate px-3 py-3.5 font-mono text-[11px] text-stone-400">
                {payment.receiptReference ?? "—"}
              </td>
              <td className="px-3 py-3.5 text-right">
                <button
                  type="button"
                  aria-label={`View details for payment ${payment.id}`}
                  onClick={() => onViewPayment(payment)}
                  className="inline-flex size-8 items-center justify-center border border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30 hover:text-white"
                >
                  <Eye aria-hidden="true" className="size-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

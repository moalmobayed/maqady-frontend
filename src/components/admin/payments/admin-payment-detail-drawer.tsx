"use client";

import { X } from "@/components/ui/icons";
import { useEffect, useId, useRef } from "react";
import type { AdminPayment } from "@/lib/admin/payments/types";
import {
  formatPaymentAmount,
  formatPaymentLabel,
  formatPaymentTimestamp,
  paymentStatusStyle,
} from "./payment-formatters";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-stone-400">{label}</dt>
      <dd className="break-words text-right text-stone-200">{value}</dd>
    </>
  );
}

export function AdminPaymentDetailDrawer({
  payment,
  onClose,
}: {
  payment: AdminPayment | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (payment && !dialog.open) {
      dialog.showModal();
    } else if (!payment && dialog.open) {
      dialog.close();
    }
  }, [payment]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh w-full max-h-none max-w-none border-y-0 border-r-0 border-l border-white/[0.12] bg-[#171412] p-0 text-stone-100 shadow-2xl backdrop:bg-black/65 sm:w-[420px]"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {payment && (
        <div className="flex h-full flex-col overflow-y-auto">
          <header className="flex items-start justify-between gap-5 border-b border-white/[0.08] p-5">
            <div className="min-w-0">
              <p className="font-mono text-xs text-stone-400">
                Payment #{payment.id}
              </p>
              <h2
                id={titleId}
                className="font-admin-display mt-1 text-2xl font-semibold uppercase leading-tight tracking-wide text-stone-100"
              >
                {formatPaymentAmount(payment.amount)}
              </h2>
              <span
                className={`mt-3 inline-flex px-2 py-1 text-[10px] font-medium ${paymentStatusStyle(payment.status)}`}
              >
                {formatPaymentLabel(payment.status)}
              </span>
            </div>
            <button
              type="button"
              autoFocus
              aria-label="Close payment details"
              onClick={onClose}
              className="inline-flex size-9 shrink-0 items-center justify-center border border-white/[0.14] text-stone-300 hover:border-white/30 hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </header>

          <div className="space-y-5 p-5">
            <dl className="grid grid-cols-[minmax(90px,0.7fr)_minmax(0,1.3fr)] gap-x-3 gap-y-3 text-xs">
              <DetailRow label="Booking" value={payment.booking.reference} />
              <DetailRow
                label="Customer"
                value={payment.booking.contactName || "Not provided"}
              />
              <DetailRow label="Kind" value={formatPaymentLabel(payment.kind)} />
              <DetailRow
                label="Purpose"
                value={formatPaymentLabel(payment.purpose)}
              />
              <DetailRow
                label="Method"
                value={formatPaymentLabel(payment.method)}
              />
              {payment.walletType && (
                <DetailRow
                  label="Wallet"
                  value={formatPaymentLabel(payment.walletType)}
                />
              )}
              <DetailRow
                label="Channel"
                value={formatPaymentLabel(payment.channel)}
              />
              <DetailRow
                label="Ledger status"
                value={formatPaymentLabel(payment.ledgerStatus)}
              />
              <DetailRow label="Theater" value={payment.theater.name} />
              <DetailRow
                label="Amount"
                value={formatPaymentAmount(payment.amount)}
              />
              <DetailRow
                label="Refunded"
                value={payment.refundedAmount ? formatPaymentAmount(payment.refundedAmount) : "—"}
              />
              <DetailRow
                label="Pending refund"
                value={payment.pendingRefundAmount ? formatPaymentAmount(payment.pendingRefundAmount) : "—"}
              />
              <DetailRow
                label="Receipt reference"
                value={payment.receiptReference ?? "—"}
              />
              <DetailRow
                label="Created"
                value={formatPaymentTimestamp(payment.createdAt)}
              />
              <DetailRow
                label="Occurred"
                value={formatPaymentTimestamp(payment.occurredAt)}
              />
              <DetailRow
                label="Completed"
                value={
                  payment.completedAt
                    ? formatPaymentTimestamp(payment.completedAt)
                    : "Not completed"
                }
              />
              <DetailRow
                label="Collected by"
                value={payment.collectedBy?.fullName ?? "—"}
              />
              <DetailRow
                label="Paid out"
                value={
                  payment.paidOutAt
                    ? formatPaymentTimestamp(payment.paidOutAt)
                    : "Not paid out"
                }
              />
              {payment.paidOutBy && (
                <DetailRow
                  label="Paid out by"
                  value={payment.paidOutBy.fullName}
                />
              )}
            </dl>

            {payment.failureReason && (
              <p className="border-l-2 border-rose-400/60 pl-3 text-xs leading-5 text-rose-200">
                {formatPaymentLabel(payment.failureReason)}
              </p>
            )}

            {payment.refundOfPaymentId !== null && (
              <p className="border-l-2 border-stone-500/60 pl-3 text-xs leading-5 text-stone-400">
                This payment is a refund of payment #{payment.refundOfPaymentId}.
              </p>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}

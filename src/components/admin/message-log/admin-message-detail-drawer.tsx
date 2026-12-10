"use client";

import { AlertCircle, LoaderCircle, RotateCw, X } from "@/components/ui/icons";
import { useEffect, useId, useRef } from "react";
import { useAdminMessageDetail } from "@/lib/admin/message-log/queries";
import { messageTitle, type AdminMessageLogEntry } from "@/lib/admin/message-log/types";

const statusStyles = {
  sent: "bg-emerald-400/[0.12] text-emerald-300",
  queued: "bg-amber-400/[0.12] text-amber-200",
  failed: "bg-rose-400/[0.12] text-rose-300",
} as const;

const statusLabels = {
  sent: "Sent",
  queued: "Queued",
  failed: "Failed",
} as const;

function formatMessageTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    hour12: true,
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function AdminMessageDetailDrawer({
  message,
  onClose,
}: {
  message: AdminMessageLogEntry | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const query = useAdminMessageDetail(message?.id ?? null);
  const detail = query.data;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (message && !dialog.open) {
      dialog.showModal();
    } else if (!message && dialog.open) {
      dialog.close();
    }
  }, [message]);

  const timestamp =
    detail?.sentAt ?? detail?.nextAttemptAt ?? detail?.createdAt;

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
      {message && (
        <div className="flex h-full flex-col overflow-y-auto">
          <header className="flex items-start justify-between gap-5 border-b border-white/[0.08] p-5">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-admin-display text-2xl font-semibold uppercase leading-tight tracking-wide text-stone-100"
              >
                {messageTitle(detail ?? message)}
              </h2>
              <span
                className={`mt-3 inline-flex px-2 py-1 text-[10px] font-medium ${statusStyles[detail?.status ?? message.status]}`}
              >
                {statusLabels[detail?.status ?? message.status]}
              </span>
            </div>
            <button
              type="button"
              autoFocus
              aria-label="Close message details"
              onClick={onClose}
              className="inline-flex size-9 shrink-0 items-center justify-center border border-white/[0.14] text-stone-300 hover:border-white/30 hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </header>

          <div className="space-y-5 p-5">
            {query.isPending ? (
              <div
                role="status"
                className="flex min-h-28 items-center justify-center gap-2 text-sm text-stone-400"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Loading message details
              </div>
            ) : query.isError ? (
              <div
                role="alert"
                className="border border-rose-400/20 bg-rose-400/[0.05] p-4"
              >
                <div className="flex items-start gap-2 text-sm text-rose-200">
                  <AlertCircle
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <p>{query.error.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  className="mt-3 inline-flex min-h-8 items-center gap-2 border border-white/[0.14] px-3 text-xs text-stone-200 hover:border-white/30"
                >
                  <RotateCw aria-hidden="true" className="size-3" />
                  Try again
                </button>
              </div>
            ) : detail ? (
              <>
                <dl className="grid grid-cols-[76px_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
                  <dt className="text-stone-400">Channel</dt>
                  <dd className="text-stone-200">
                    {detail.channel === "email" ? "Email" : "SMS"}
                  </dd>
                  <dt className="text-stone-400">To</dt>
                  <dd className="break-all font-mono text-[11px] text-stone-200">
                    {detail.recipient}
                  </dd>
                  <dt className="text-stone-400">
                    {detail.sentAt
                      ? "Sent at"
                      : detail.nextAttemptAt
                        ? "Retry at"
                        : "Created"}
                  </dt>
                  <dd className="text-stone-200">
                    {formatMessageTimestamp(timestamp ?? detail.createdAt)} ·
                    Cairo time
                  </dd>
                  <dt className="text-stone-400">Attempts</dt>
                  <dd className="text-stone-200">{detail.attempts}</dd>
                  {detail.lastErrorCode && (
                    <>
                      <dt className="text-stone-400">Error</dt>
                      <dd className="break-all font-mono text-[11px] text-rose-200">
                        {detail.lastErrorCode}
                      </dd>
                    </>
                  )}
                  {detail.related.bookingId !== null && (
                    <>
                      <dt className="text-stone-400">Booking</dt>
                      <dd className="font-mono text-stone-200">
                        #{detail.related.bookingId}
                      </dd>
                    </>
                  )}
                </dl>

                <div className="border border-white/[0.08] bg-[#100e0d] p-3 text-xs leading-5 text-stone-300">
                  <p className="whitespace-pre-wrap break-words" dir="auto">
                    {detail.bodyText}
                  </p>
                </div>

                <p className="border-l-2 border-stone-500/60 pl-3 text-[11px] leading-5 text-stone-400">
                  One-time links are removed from the log. Resending creates a
                  new link and invalidates the old one.
                </p>
              </>
            ) : null}
          </div>
        </div>
      )}
    </dialog>
  );
}

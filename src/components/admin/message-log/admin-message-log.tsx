"use client";

import {
  AlertCircle,
  LoaderCircle,
  Mail,
  MessageCircle,
  RotateCw,
} from "@/components/ui/icons";
import { useMemo, useState } from "react";
import { AdminMessageDetailDrawer } from "@/components/admin/message-log/admin-message-detail-drawer";
import { AdminMessageLogSkeleton } from "@/components/admin/message-log/admin-message-log-skeleton";
import { AdminMessageLogTable } from "@/components/admin/message-log/admin-message-log-table";
import { useAdminMessagesInfinite } from "@/lib/admin/message-log/queries";
import type {
  AdminMessageChannel,
  AdminMessageLogEntry,
  AdminMessageStatus,
} from "@/lib/admin/message-log/types";

type ChannelFilter = "all" | AdminMessageChannel;
type StatusFilter = "all" | AdminMessageStatus;

const channelFilters: { value: ChannelFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
];

const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "queued", label: "Queued" },
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
];

function getStatusCount(
  status: StatusFilter,
  messages: readonly AdminMessageLogEntry[],
) {
  if (status === "all") return messages.length;
  return messages.filter((message) => message.status === status).length;
}

export function AdminMessageLog() {
  const query = useAdminMessagesInfinite();
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedMessage, setSelectedMessage] =
    useState<AdminMessageLogEntry | null>(null);

  const messages = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  const filteredMessages = useMemo(
    () =>
      messages.filter(
        (message) =>
          (channelFilter === "all" || message.channel === channelFilter) &&
          (statusFilter === "all" || message.status === statusFilter),
      ),
    [channelFilter, messages, statusFilter],
  );

  if (query.isPending) {
    return <AdminMessageLogSkeleton />;
  }

  if (!query.data) {
    return (
      <div className="mx-auto max-w-xl border border-rose-400/20 bg-rose-400/[0.05] p-6 text-center">
        <p role="alert" className="text-sm text-rose-200">
          {query.error instanceof Error
            ? query.error.message
            : "We couldn't load the message log. Please try again."}
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="mt-4 inline-flex min-h-9 items-center gap-2 border border-white/15 px-4 py-2 text-sm text-stone-100 hover:border-white/30"
        >
          <RotateCw aria-hidden="true" className="size-3.5" />
          Try again
        </button>
      </div>
    );
  }

  const total = query.data.pages[0]?.total ?? 0;

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
          Team &amp; logs <span className="text-stone-500">·</span>{" "}
          <span className="text-stone-400">Delivery history</span>
        </p>
        <h1 className="font-cinema-display mt-1 text-4xl font-bold uppercase leading-none tracking-wide text-stone-100 sm:text-5xl">
          Message log
        </h1>
        <p className="mt-2 max-w-2xl text-xs leading-5 text-stone-400 sm:text-sm">
          Every email and SMS Maqady sends, with its delivery status. Password
          reset, verification, invite and ticket links are one-time links, so
          they&apos;re never shown here.
        </p>
      </header>

      <section className="border border-white/[0.07] bg-[#151311]">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter by channel"
            className="flex items-center gap-1"
          >
            {channelFilters.map(({ value, label }) => {
              const isSelected = channelFilter === value;
              const ChannelIcon =
                value === "email"
                  ? Mail
                  : value === "sms"
                    ? MessageCircle
                    : null;

              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setChannelFilter(value)}
                  className={`inline-flex min-h-8 items-center gap-1.5 border px-3 text-xs font-medium ${
                    isSelected
                      ? "border-stone-100 bg-stone-100 text-[#100e0d]"
                      : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {ChannelIcon ? (
                    <ChannelIcon aria-hidden="true" className="size-3" />
                  ) : null}
                  {label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter by delivery status"
            className="flex flex-wrap items-center gap-1"
          >
            {statusFilters.map(({ value, label }) => {
              const isSelected = statusFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(value)}
                  className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-[11px] ${
                    isSelected
                      ? "border-stone-100 bg-stone-100 font-semibold text-[#100e0d]"
                      : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {label}
                  <span
                    className={isSelected ? "opacity-70" : "text-stone-500"}
                  >
                    {getStatusCount(value, messages)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredMessages.length ? (
          <AdminMessageLogTable
            messages={filteredMessages}
            onViewMessage={setSelectedMessage}
          />
        ) : (
          <p className="px-4 py-10 text-center text-sm text-stone-400">
            No messages match these filters.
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
                : "We couldn't load more messages."}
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
          Showing {filteredMessages.length.toLocaleString("en-GB")} messages in
          loaded results · {total.toLocaleString("en-GB")} total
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
            {query.isFetchingNextPage ? "Loading messages" : "Load more"}
          </button>
        )}
      </footer>

      <AdminMessageDetailDrawer
        message={selectedMessage}
        onClose={() => setSelectedMessage(null)}
      />
    </div>
  );
}

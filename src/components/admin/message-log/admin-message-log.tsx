"use client";

import { useState } from "react";
import { AdminMessageDetailDrawer } from "@/components/admin/message-log/admin-message-detail-drawer";
import {
  messageColumns,
  statusLabels,
} from "@/components/admin/message-log/admin-message-log-table";
import {
  DataTable,
  useTableQuery,
  type DataTableToolbar,
} from "@/components/ui/data-table";
import { LIST_PERIOD_OPTIONS } from "@/lib/admin/list-query";
import {
  adminMessageKeys,
  fetchAdminMessagesPage,
} from "@/lib/admin/message-log/queries";
import type { AdminMessageLogEntry } from "@/lib/admin/message-log/types";

const toolbar: DataTableToolbar = {
  filters: [
    {
      id: "channel",
      label: "Channel",
      options: [
        { value: "email", label: "Email" },
        { value: "sms", label: "SMS" },
      ],
    },
    {
      id: "status",
      label: "Status",
      allLabel: "Any status",
      options: Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
    },
    { id: "period", label: "Period", allLabel: "All time", options: LIST_PERIOD_OPTIONS },
  ],
  sortOptions: [{ value: "createdAt", label: "Time" }],
};

export function AdminMessageLog() {
  const table = useTableQuery({
    queryKey: adminMessageKeys.list,
    fetchPage: fetchAdminMessagesPage,
  });
  const [selectedMessage, setSelectedMessage] =
    useState<AdminMessageLogEntry | null>(null);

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

      <DataTable
        caption="Messages sent by Maqady"
        storageKey="admin-messages"
        columns={messageColumns(setSelectedMessage)}
        rows={table.rows}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={table.setState}
        toolbar={toolbar}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        getRowId={(message) => String(message.id)}
        onRowClick={setSelectedMessage}
        emptyMessage="No messages match these filters."
      />

      <AdminMessageDetailDrawer
        message={selectedMessage}
        onClose={() => setSelectedMessage(null)}
      />
    </div>
  );
}

import type { ColumnDef } from "@tanstack/react-table";
import { Eye, Mail, MessageCircle } from "@/components/ui/icons";
import type { DataTableColumnMeta } from "@/components/ui/data-table";
import { messageTitle, type AdminMessageLogEntry } from "@/lib/admin/message-log/types";

function formatMessageTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hour12: true,
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

const statusStyles = {
  sent: "bg-emerald-400/[0.12] text-emerald-300",
  queued: "bg-amber-400/[0.12] text-amber-200",
  failed: "bg-rose-400/[0.12] text-rose-300",
} as const;

export const statusLabels = {
  sent: "Sent",
  queued: "Queued",
  failed: "Failed",
} as const;

type Column = ColumnDef<AdminMessageLogEntry> & { meta?: DataTableColumnMeta };

/** The message log's columns, for DataTable; the eye button opens the message. */
export function messageColumns(
  onViewMessage: (message: AdminMessageLogEntry) => void,
): Column[] {
  return [
    {
      id: "createdAt",
      header: "Time",
      meta: { sortKey: "createdAt", alwaysVisible: true, className: "whitespace-nowrap" },
      cell: ({ row: { original: message } }) => (
        <span className="font-mono text-[11px] text-stone-400">
          {formatMessageTime(message.sentAt ?? message.createdAt)}
        </span>
      ),
    },
    {
      id: "channel",
      header: "Channel",
      meta: { className: "whitespace-nowrap" },
      cell: ({ row: { original: message } }) => {
        const ChannelIcon = message.channel === "email" ? Mail : MessageCircle;
        return (
          <span className="inline-flex items-center gap-2 text-xs text-stone-300">
            <ChannelIcon aria-hidden="true" className="size-3.5" />
            {message.channel === "email" ? "Email" : "SMS"}
          </span>
        );
      },
    },
    {
      id: "recipient",
      header: "To",
      cell: ({ row: { original: message } }) => (
        <span className="block max-w-[190px] truncate font-mono text-[11px] text-stone-300">
          {message.recipient}
        </span>
      ),
    },
    {
      id: "subject",
      header: "Message",
      cell: ({ row: { original: message } }) => (
        <span className="block max-w-[330px] truncate text-xs font-medium text-stone-100">
          {messageTitle(message)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      meta: { className: "whitespace-nowrap" },
      cell: ({ row: { original: message } }) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium ${statusStyles[message.status]}`}
        >
          <span aria-hidden="true" className="size-1 rounded-full bg-current" />
          {statusLabels[message.status]}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-right">Actions</span>,
      meta: { label: "Actions", alwaysVisible: true },
      cell: ({ row: { original: message } }) => (
        <div className="text-right">
          <button
            type="button"
            aria-label={`View message: ${messageTitle(message)}`}
            onClick={(event) => {
              event.stopPropagation();
              onViewMessage(message);
            }}
            className="inline-flex size-8 items-center justify-center border border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30 hover:text-white"
          >
            <Eye aria-hidden="true" className="size-4" />
          </button>
        </div>
      ),
    },
  ];
}

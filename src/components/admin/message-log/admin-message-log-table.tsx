import { Eye, Mail, MessageCircle } from "@/components/ui/icons";
import type { AdminMessageLogEntry } from "@/lib/admin/message-log/types";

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

const statusLabels = {
  sent: "Sent",
  queued: "Queued",
  failed: "Failed",
} as const;

export function AdminMessageLogTable({
  messages,
  onViewMessage,
}: {
  messages: readonly AdminMessageLogEntry[];
  onViewMessage: (message: AdminMessageLogEntry) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="admin-data-table w-full min-w-[790px] text-left">
        <thead>
          <tr className="border-b border-white/[0.08] bg-[#100e0d] text-[10px] font-medium uppercase tracking-[0.15em] text-stone-400">
            <th scope="col" className="px-3 py-3 font-medium">
              Time
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Channel
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              To
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Message
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-3 py-3 text-right font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {messages.map((message) => {
            const ChannelIcon =
              message.channel === "email" ? Mail : MessageCircle;

            return (
              <tr
                key={message.id}
                className="border-b border-white/[0.06] text-xs text-stone-300 last:border-b-0 hover:bg-white/[0.02]"
              >
                <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11px] text-stone-400">
                  {formatMessageTime(message.sentAt ?? message.createdAt)}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5">
                  <span className="inline-flex items-center gap-2">
                    <ChannelIcon aria-hidden="true" className="size-3.5" />
                    {message.channel === "email" ? "Email" : "SMS"}
                  </span>
                </td>
                <td className="max-w-[190px] truncate px-3 py-3.5 font-mono text-[11px] text-stone-300">
                  {message.recipient}
                </td>
                <td className="max-w-[330px] truncate px-3 py-3.5 font-medium text-stone-100">
                  {message.subject}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-[10px] font-medium ${statusStyles[message.status]}`}
                  >
                    <span aria-hidden="true" className="size-1 rounded-full bg-current" />
                    {statusLabels[message.status]}
                  </span>
                </td>
                <td className="px-3 py-3.5 text-right">
                  <button
                    type="button"
                    aria-label={`View message: ${message.subject}`}
                    onClick={() => onViewMessage(message)}
                    className="inline-flex size-8 items-center justify-center border border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30 hover:text-white"
                  >
                    <Eye aria-hidden="true" className="size-4" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

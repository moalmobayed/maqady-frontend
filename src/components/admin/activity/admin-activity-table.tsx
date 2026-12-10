import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableColumnMeta } from "@/components/ui/data-table";
import type { AdminActivityEntry } from "@/lib/admin/activity/types";

export function titleCase(value: string) {
  return value
    .split(/[._\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatActivityTime(value: string) {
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

function formatDetail(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (value === null) return "None";

  try {
    return JSON.stringify(value);
  } catch {
    return "Unavailable";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getChangedFieldLabel(value: unknown): string {
  if (isRecord(value)) {
    for (const key of ["field", "name", "key"]) {
      if (typeof value[key] === "string") return value[key];
    }
  }

  return formatDetail(value);
}

function actorName(entry: AdminActivityEntry) {
  if (entry.actor.staff) return entry.actor.staff.fullName;
  if (entry.actor.customerId !== null) {
    return `Customer #${entry.actor.customerId}`;
  }
  return titleCase(entry.actor.kind);
}

function ActivityDetails({ entry }: { entry: AdminActivityEntry }) {
  const metadataEntries = Object.entries(entry.metadata).slice(0, 4);

  if (!entry.changedFields.length && !metadataEntries.length) {
    return <span className="text-stone-500">—</span>;
  }

  return (
    <div className="flex max-w-[360px] flex-wrap gap-1.5">
      {entry.changedFields.slice(0, 3).map((field, index) => (
        <span
          key={`changed-${index}`}
          className="inline-flex max-w-full items-center border border-orange-400/20 bg-orange-400/[0.06] px-1.5 py-0.5 text-xs text-orange-200"
          title={getChangedFieldLabel(field)}
        >
          <span className="truncate">{getChangedFieldLabel(field)}</span>
        </span>
      ))}
      {metadataEntries.map(([key, value]) => (
        <span
          key={key}
          className="inline-flex max-w-full items-center gap-1 border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-xs text-stone-300"
          title={`${titleCase(key)}: ${formatDetail(value)}`}
        >
          <span className="text-stone-500">{titleCase(key)}:</span>
          <span className="truncate">{formatDetail(value)}</span>
        </span>
      ))}
    </div>
  );
}

type Column = ColumnDef<AdminActivityEntry> & { meta?: DataTableColumnMeta };

/** The activity log's columns, for DataTable. */
export const activityColumns: Column[] = [
  {
    id: "occurredAt",
    header: "Time",
    meta: { sortKey: "occurredAt", alwaysVisible: true, className: "whitespace-nowrap" },
    cell: ({ row: { original: entry } }) => (
      <>
        <time dateTime={entry.occurredAt} className="text-sm text-stone-300">
          {formatActivityTime(entry.occurredAt)}
        </time>
        <span className="mt-1 block text-xs text-stone-500">
          Cinema date {entry.cinemaDate}
        </span>
      </>
    ),
  },
  {
    id: "action",
    header: "Action",
    cell: ({ row: { original: entry } }) => (
      <span className="inline-flex border border-orange-400/20 bg-orange-400/[0.08] px-2 py-1 text-xs font-medium text-orange-200">
        {titleCase(entry.action)}
      </span>
    ),
  },
  {
    id: "actor",
    header: "Actor",
    cell: ({ row: { original: entry } }) => (
      <>
        <span className="block max-w-[180px] truncate text-sm text-stone-200" title={actorName(entry)}>
          {actorName(entry)}
        </span>
        <span className="mt-1 block text-xs text-stone-500">
          {titleCase(entry.actor.kind)}
        </span>
      </>
    ),
  },
  {
    id: "entity",
    header: "Entity",
    meta: { className: "whitespace-nowrap" },
    cell: ({ row: { original: entry } }) => (
      <span className="text-sm text-stone-300">
        {titleCase(entry.entity.type)}
        {entry.entity.id !== null ? (
          <>
            {" "}
            <span className="font-mono text-xs text-stone-400">
              #{entry.entity.id}
            </span>
          </>
        ) : null}
      </span>
    ),
  },
  {
    id: "booking",
    header: "Booking",
    meta: { className: "whitespace-nowrap" },
    cell: ({ row: { original: entry } }) =>
      entry.booking ? (
        <span className="font-mono text-xs text-stone-200">
          {entry.booking.reference}
        </span>
      ) : (
        <span className="text-stone-500">—</span>
      ),
  },
  {
    id: "details",
    header: "Details",
    cell: ({ row: { original: entry } }) => <ActivityDetails entry={entry} />,
  },
];

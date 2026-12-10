import type { ReactNode } from "react";

export type SortOrder = "asc" | "desc";

/** One choice in a filter or sort select. */
export type SelectOption = { value: string; label: string };

/** A filter shown as a select above the table; "" means "all". */
export type TableFilter = {
  id: string;
  label: string;
  options: readonly SelectOption[];
  /** Shown for the empty value; defaults to "All". */
  allLabel?: string;
};

/** What the table asks the server (or the local pager) for. */
export type TableQueryState = {
  page: number;
  pageSize: number;
  sort: string | null;
  order: SortOrder;
  q: string;
  filters: Record<string, string>;
};

/** One page of rows, as the admin API answers in page mode. */
export type PageResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** Extra, per-column settings read by DataTable (put on `columnDef.meta`). */
export type DataTableColumnMeta = {
  /** Name in the "Columns" menu; defaults to the header text or the column id. */
  label?: string;
  /** The `sort` key this column's header sorts by. */
  sortKey?: string;
  /** Tailwind classes for the header and cells of this column. */
  className?: string;
  /** Can't be hidden from the Columns menu. */
  alwaysVisible?: boolean;
};

export type DataTableToolbar = {
  /** Shows a search box; the text lands in `state.q`. */
  search?: { placeholder: string };
  filters?: readonly TableFilter[];
  /** The sort choices; leave empty to hide the sort selects. */
  sortOptions?: readonly SelectOption[];
  /** Anything else for the toolbar's right side (e.g. an ExportMenu). */
  actions?: ReactNode;
};

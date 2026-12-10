"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  Ban,
  Eye,
  LoaderCircle,
  RotateCw,
  X,
} from "@/components/ui/icons";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  DataTable,
  ExportMenu,
  useTableQuery,
  type SelectOption,
  type TableFilter,
} from "@/components/ui/data-table";
import {
  adminCustomerKeys,
  fetchAdminCustomersTablePage,
  searchable,
  useAdminCustomerDetail,
  useDeleteAdminCustomer,
  useRequestAdminCustomerPasswordReset,
  useUpdateAdminCustomer,
} from "@/lib/admin/customers/queries";
import type {
  AdminCustomer,
  AdminCustomerDetail,
  AdminCustomerUpdatePayload,
} from "@/lib/admin/customers/types";
import { useToast } from "@/components/ui/toast-provider";

function formatMonthYear(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

function formatBookingDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

function customerInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function formatSpent(customer: AdminCustomer) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: customer.stats.spent.currency,
    maximumFractionDigits: 2,
  }).format(customer.stats.spent.amount);
}

function CustomerEditForm({
  customer,
  onDeleted,
}: {
  customer: AdminCustomer;
  onDeleted: () => void;
}) {
  const updateCustomer = useUpdateAdminCustomer();
  const deleteCustomer = useDeleteAdminCustomer();
  const passwordReset = useRequestAdminCustomerPasswordReset();
  const showToast = useToast();
  const [savedCustomer, setSavedCustomer] = useState(customer);
  const [draft, setDraft] = useState({
    fullName: customer.fullName,
    email: customer.email,
    phone: customer.phone ?? "",
  });
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmStatusChange, setConfirmStatusChange] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteIdempotencyKey = useRef<string | null>(null);
  const [confirmPasswordReset, setConfirmPasswordReset] = useState(false);
  const [passwordResetError, setPasswordResetError] = useState<string | null>(
    null,
  );
  const passwordResetIdempotencyKey = useRef<string | null>(null);

  const hasChanges =
    draft.fullName !== savedCustomer.fullName ||
    draft.email !== savedCustomer.email ||
    (draft.phone.trim() || null) !== savedCustomer.phone;
  const isDraftValid =
    Boolean(draft.fullName.trim()) &&
    draft.fullName.trim().length <= 120 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()) &&
    draft.email.trim().length <= 254 &&
    draft.phone.trim().length <= 32;

  async function submitCustomerUpdate(
    payload: AdminCustomerUpdatePayload,
    successMessage: string,
  ) {
    setMutationError(null);
    setSaveNotice(null);
    try {
      const updatedCustomer = await updateCustomer.mutateAsync({
        id: savedCustomer.id,
        payload,
      });
      setSavedCustomer(updatedCustomer);
      setDraft({
        fullName: updatedCustomer.fullName,
        email: updatedCustomer.email,
        phone: updatedCustomer.phone ?? "",
      });
      setSaveNotice(successMessage);
      return true;
    } catch (error) {
      setMutationError(
        error instanceof Error
          ? error.message
          : "We couldn't update this customer. Please try again.",
      );
      return false;
    }
  }

  async function saveCustomerDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isDraftValid || !hasChanges) return;

    await submitCustomerUpdate(
      {
        fullName: draft.fullName.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim() || null,
        status: savedCustomer.status,
      },
      "Customer details saved.",
    );
  }

  async function changeCustomerStatus() {
    if (hasChanges) return;
    const updated = await submitCustomerUpdate(
      {
        fullName: savedCustomer.fullName,
        email: savedCustomer.email,
        phone: savedCustomer.phone,
        status: savedCustomer.status === "active" ? "blocked" : "active",
      },
      "Customer status updated.",
    );
    if (updated) setConfirmStatusChange(false);
  }

  function closeDeleteDialog() {
    if (deleteCustomer.isPending) return;
    setConfirmDelete(false);
    setDeleteError(null);
    deleteIdempotencyKey.current = null;
  }

  async function deleteCustomerAccount() {
    if (deleteCustomer.isPending) return;
    const idempotencyKey =
      deleteIdempotencyKey.current ?? crypto.randomUUID();
    deleteIdempotencyKey.current = idempotencyKey;
    setDeleteError(null);

    try {
      const result = await deleteCustomer.mutateAsync({
        id: savedCustomer.id,
        idempotencyKey,
      });
      deleteIdempotencyKey.current = null;
      showToast({
        title: "Customer account anonymised",
        message: `${result.bookingsKept} booking records were retained.`,
        variant: "success",
      });
      onDeleted();
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "We couldn't anonymise this customer account. Please try again.",
      );
    }
  }

  function closePasswordResetDialog() {
    if (passwordReset.isPending) return;
    setConfirmPasswordReset(false);
    setPasswordResetError(null);
    passwordResetIdempotencyKey.current = null;
  }

  async function sendPasswordResetEmail() {
    if (passwordReset.isPending) return;
    const idempotencyKey =
      passwordResetIdempotencyKey.current ?? crypto.randomUUID();
    passwordResetIdempotencyKey.current = idempotencyKey;
    setPasswordResetError(null);

    try {
      const result = await passwordReset.mutateAsync({
        id: savedCustomer.id,
        idempotencyKey,
      });
      passwordResetIdempotencyKey.current = null;
      setConfirmPasswordReset(false);
      showToast({
        title: "Password reset email queued",
        message: `An ${result.channel} reset request was queued. The reset link is not shown here.`,
        variant: "success",
      });
    } catch (error) {
      setPasswordResetError(
        error instanceof Error
          ? error.message
          : "We couldn't queue a password reset email. Please try again.",
      );
    }
  }

  return (
    <>
      <form onSubmit={saveCustomerDetails} className="space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-stone-300">
            Name
          </span>
          <input
            required
            maxLength={120}
            autoComplete="name"
            value={draft.fullName}
            onChange={(event) => {
              setDraft((current) => ({
                ...current,
                fullName: event.target.value,
              }));
              setSaveNotice(null);
              setMutationError(null);
            }}
            className="min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 py-2.5 text-sm text-stone-200 outline-none focus:border-orange-400/50"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-stone-300">
            Email
          </span>
          <input
            required
            type="email"
            maxLength={254}
            autoComplete="email"
            value={draft.email}
            onChange={(event) => {
              setDraft((current) => ({
                ...current,
                email: event.target.value,
              }));
              setSaveNotice(null);
              setMutationError(null);
            }}
            className="min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 py-2.5 text-sm text-stone-200 outline-none focus:border-orange-400/50"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-stone-300">
            Phone
          </span>
          <input
            type="tel"
            maxLength={32}
            autoComplete="tel"
            value={draft.phone}
            onChange={(event) => {
              setDraft((current) => ({
                ...current,
                phone: event.target.value,
              }));
              setSaveNotice(null);
              setMutationError(null);
            }}
            className="min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 py-2.5 text-sm text-stone-200 outline-none focus:border-orange-400/50"
          />
        </label>
        <button
          type="submit"
          disabled={
            updateCustomer.isPending ||
            !hasChanges ||
            !isDraftValid
          }
          className="min-h-10 w-full bg-[#292420] px-4 text-sm font-semibold text-stone-100 hover:bg-[#332d28] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {updateCustomer.isPending ? "Saving details" : "Save details"}
        </button>
        {saveNotice && (
          <p role="status" className="text-xs text-emerald-300">
            {saveNotice}
          </p>
        )}
        {mutationError && (
          <p role="alert" className="text-xs text-rose-200">
            {mutationError}
          </p>
        )}
      </form>

      <section className="space-y-2 border-t border-white/[0.08] pt-4">
        <button
          type="button"
          disabled={updateCustomer.isPending || hasChanges}
          onClick={() => setConfirmStatusChange(true)}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 border border-rose-400/30 px-3 text-sm font-medium text-rose-300 hover:bg-rose-400/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Ban aria-hidden="true" className="size-4" />
          {savedCustomer.status === "active" ? "Block customer" : "Unblock customer"}
        </button>
        <button
          type="button"
          disabled={passwordReset.isPending}
          onClick={() => {
            setPasswordResetError(null);
            setConfirmPasswordReset(true);
          }}
          className="min-h-10 w-full border border-white/[0.12] px-3 text-sm text-stone-200 hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send password reset email
        </button>
        <button
          type="button"
          disabled={deleteCustomer.isPending}
          onClick={() => {
            setDeleteError(null);
            setConfirmDelete(true);
          }}
          className="min-h-10 w-full px-3 text-sm text-rose-300 hover:bg-rose-400/[0.06] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Delete account
        </button>
      </section>

      <ConfirmationDialog
        open={confirmPasswordReset}
        onClose={closePasswordResetDialog}
        onConfirm={() => void sendPasswordResetEmail()}
        title="Send password reset email?"
        description={`Queue a password reset email for ${savedCustomer.email}. The reset link will be delivered by email and will not be displayed here.`}
        confirmLabel="Send reset email"
        pending={passwordReset.isPending}
      >
        {passwordResetError && (
          <p
            role="alert"
            className="border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-sm text-red-100"
          >
            {passwordResetError}
          </p>
        )}
      </ConfirmationDialog>

      <ConfirmationDialog
        open={confirmStatusChange}
        onClose={() => {
          if (!updateCustomer.isPending) setConfirmStatusChange(false);
        }}
        onConfirm={() => void changeCustomerStatus()}
        title={
          savedCustomer.status === "active"
            ? "Block customer?"
            : "Unblock customer?"
        }
        description={
          savedCustomer.status === "active"
            ? `This will block ${savedCustomer.fullName} from accessing their customer account.`
            : `This will restore ${savedCustomer.fullName}'s access to their customer account.`
        }
        confirmLabel={
          savedCustomer.status === "active"
            ? "Block customer"
            : "Unblock customer"
        }
        intent={savedCustomer.status === "active" ? "danger" : "default"}
        pending={updateCustomer.isPending}
      >
        {mutationError && (
          <p role="alert" className="text-sm text-rose-200">
            {mutationError}
          </p>
        )}
      </ConfirmationDialog>

      <ConfirmationDialog
        open={confirmDelete}
        onClose={closeDeleteDialog}
        onConfirm={() => void deleteCustomerAccount()}
        title="Delete customer account?"
        description="This anonymises the customer's personal account data and revokes account access. Existing booking records are retained. This action cannot be undone."
        confirmLabel="Anonymise account"
        intent="danger"
        pending={deleteCustomer.isPending}
      >
        {deleteError && (
          <p
            role="alert"
            className="border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-sm text-red-100"
          >
            {deleteError}
          </p>
        )}
      </ConfirmationDialog>
    </>
  );
}

function CustomerDetailDrawer({
  customer,
  onClose,
}: {
  customer: AdminCustomer | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const detailQuery = useAdminCustomerDetail(customer?.id ?? null);
  const details: AdminCustomerDetail | AdminCustomer | null =
    detailQuery.data ?? customer;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (customer && !dialog.open) {
      dialog.showModal();
    } else if (!customer && dialog.open) {
      dialog.close();
    }
  }, [customer]);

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
      {customer && details && (
        <div className="flex h-full flex-col overflow-y-auto">
          <header className="flex items-start justify-between gap-4 border-b border-white/[0.08] p-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-orange-400/20 bg-orange-400/[0.08] text-sm font-semibold text-orange-200">
                {customerInitials(details.fullName)}
              </span>
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-admin-display truncate text-2xl font-semibold uppercase leading-tight tracking-wide text-stone-100"
                >
                  {details.fullName}
                </h2>
                <p className="mt-1 text-xs text-stone-400">
                  Customer since {formatMonthYear(details.joinedAt)} ·{" "}
                  {details.status === "active" ? "Active" : "Blocked"}
                </p>
              </div>
            </div>
            <button
              type="button"
              autoFocus
              aria-label="Close customer details"
              onClick={onClose}
              className="inline-flex size-9 shrink-0 items-center justify-center border border-white/[0.14] text-stone-300 hover:border-white/30 hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </header>

          <div className="space-y-5 p-5">
            <dl className="grid grid-cols-3 gap-2">
              {[
                { label: "Bookings", value: details.stats.bookings },
                { label: "Spent", value: formatSpent(details) },
                { label: "No-shows", value: details.stats.noShows },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="min-w-0 border border-white/[0.08] bg-[#100e0d] p-2.5"
                >
                  <dt className="truncate text-[10px] text-stone-400">
                    {label}
                  </dt>
                  <dd className="mt-1 truncate font-admin-display text-lg leading-tight text-stone-100">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

            {detailQuery.isPending ? (
              <div
                role="status"
                className="flex min-h-28 items-center justify-center gap-2 text-sm text-stone-400"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Loading customer details
              </div>
            ) : detailQuery.isError ? (
              <div
                role="alert"
                className="border border-rose-400/20 bg-rose-400/[0.05] p-4"
              >
                <p className="text-sm text-rose-200">
                  {detailQuery.error instanceof Error
                    ? detailQuery.error.message
                    : "We couldn't load this customer's details."}
                </p>
                <button
                  type="button"
                  onClick={() => void detailQuery.refetch()}
                  className="mt-3 inline-flex min-h-8 items-center gap-2 border border-white/[0.14] px-3 text-xs text-stone-200 hover:border-white/30"
                >
                  <RotateCw aria-hidden="true" className="size-3" />
                  Try again
                </button>
              </div>
            ) : detailQuery.data ? (
              <div className="space-y-5">
                <CustomerEditForm
                  key={detailQuery.data.id}
                  customer={detailQuery.data}
                  onDeleted={onClose}
                />
                <section aria-labelledby="recent-customer-bookings">
                  <h3
                    id="recent-customer-bookings"
                    className="font-admin-display text-lg font-semibold uppercase tracking-wide text-stone-100"
                  >
                    Recent bookings
                  </h3>
                  <p className="mt-2 border border-white/[0.08] bg-[#100e0d] px-3 py-4 text-sm text-stone-300">
                    {detailQuery.data.recentBookings.length === 0
                      ? "No recent bookings"
                      : `${detailQuery.data.recentBookings.length} recent bookings`}
                  </p>
                </section>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </dialog>
  );
}

const CUSTOMER_FILTERS: TableFilter[] = [
  {
    id: "status",
    label: "Status",
    allLabel: "All",
    options: [
      { value: "active", label: "Active" },
      { value: "blocked", label: "Blocked" },
    ],
  },
];

const CUSTOMER_SORTS: SelectOption[] = [
  { value: "createdAt", label: "Joined" },
  { value: "name", label: "Name" },
  { value: "email", label: "Email" },
];

function customerColumns(
  onView: (customer: AdminCustomer) => void,
): ColumnDef<AdminCustomer>[] {
  return [
    {
      id: "customer",
      header: "Customer",
      meta: { sortKey: "name", alwaysVisible: true },
      cell: ({ row: { original: customer } }) => (
        <div className="flex min-w-52 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-[#211d1a] text-[11px] font-semibold text-stone-200">
            {customerInitials(customer.fullName)}
          </span>
          <div className="min-w-0">
            <button
              type="button"
              aria-label={`View details for ${customer.fullName}`}
              onClick={() => onView(customer)}
              className="block max-w-full truncate text-left text-sm font-semibold text-stone-100 hover:text-orange-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
            >
              {customer.fullName}
            </button>
            <p className="truncate text-xs text-stone-400">{customer.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: "phone",
      header: "Phone",
      meta: { className: "whitespace-nowrap font-mono text-xs" },
      cell: ({ row }) => row.original.phone ?? "—",
    },
    {
      id: "joined",
      header: "Joined",
      meta: { sortKey: "createdAt", className: "whitespace-nowrap text-xs" },
      cell: ({ row }) => formatMonthYear(row.original.joinedAt),
    },
    {
      id: "bookings",
      header: "Bookings",
      cell: ({ row }) => row.original.stats.bookings.toLocaleString("en-GB"),
    },
    {
      id: "spent",
      header: "Spent",
      meta: { className: "whitespace-nowrap font-mono text-xs" },
      cell: ({ row }) => formatSpent(row.original),
    },
    {
      id: "lastBooking",
      header: "Last booking",
      meta: { label: "Last booking", className: "max-w-44 text-xs" },
      cell: ({ row }) =>
        row.original.stats.lastBookingAt
          ? formatBookingDate(row.original.stats.lastBookingAt)
          : "—",
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`inline-flex px-2 py-1 text-[10px] font-semibold ${
            row.original.status === "active"
              ? "bg-emerald-400/[0.12] text-emerald-300"
              : "bg-rose-400/[0.12] text-rose-300"
          }`}
        >
          {row.original.status === "active" ? "Active" : "Blocked"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      meta: { alwaysVisible: true },
      cell: ({ row: { original: customer } }) => (
        <button
          type="button"
          aria-label={`View ${customer.fullName}`}
          onClick={() => onView(customer)}
          className="inline-flex size-8 items-center justify-center border border-white/[0.12] text-stone-300 hover:border-white/30 hover:text-white"
        >
          <Eye aria-hidden="true" className="size-4" />
        </button>
      ),
    },
  ];
}

export function AdminCustomersPage() {
  const table = useTableQuery({
    queryKey: adminCustomerKeys.table,
    fetchPage: fetchAdminCustomersTablePage,
    initial: { sort: "createdAt", order: "desc" },
  });
  const [selectedCustomer, setSelectedCustomer] =
    useState<AdminCustomer | null>(null);
  const columns = useMemo(() => customerColumns(setSelectedCustomer), []);

  const activeCustomer = selectedCustomer
    ? table.rows.find((customer) => customer.id === selectedCustomer.id) ??
      selectedCustomer
    : null;
  const { q, filters } = searchable(table.requestState);
  const hasFilters = Boolean(q || filters.status);

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
            Operations <span className="text-stone-500">·</span>{" "}
            <span className="text-stone-400">
              {table.isLoading || table.error
                ? "Customer accounts"
                : `${table.total.toLocaleString("en-GB")} ${hasFilters ? "matching " : ""}accounts`}
            </span>
          </p>
          <h1 className="font-cinema-display mt-1 text-4xl font-bold uppercase leading-none tracking-wide text-stone-100 sm:text-5xl">
            Customers
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-400">
            Search customer accounts and review account and booking summaries.
          </p>
        </div>
      </header>

      <DataTable
        caption="Customer accounts"
        storageKey="admin-customers"
        columns={columns}
        rows={table.rows}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={table.setState}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        getRowId={(customer) => String(customer.id)}
        emptyMessage={
          hasFilters ? (
            <>
              <span className="block font-medium text-stone-200">No customers match this search</span>
              <span className="mt-1 block text-xs">Try another name, email, phone number, or status filter.</span>
            </>
          ) : (
            <>
              <span className="block font-medium text-stone-200">No customers found</span>
              <span className="mt-1 block text-xs">Customer records will appear here when accounts are available.</span>
            </>
          )
        }
        toolbar={{
          search: { placeholder: "Name, email or phone" },
          filters: CUSTOMER_FILTERS,
          sortOptions: CUSTOMER_SORTS,
          actions: (
            <ExportMenu
              path="exports/customers.csv"
              params={{ q, ...filters }}
              fallbackFileName="maqady-customers.csv"
              periodNote="sign-up date"
            />
          ),
        }}
      />

      <CustomerDetailDrawer
        customer={activeCustomer}
        onClose={() => setSelectedCustomer(null)}
      />
    </div>
  );
}

"use client";

import {
  AlertCircle,
  Ban,
  Download,
  Eye,
  LoaderCircle,
  RotateCw,
  Search,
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
import { AdminCustomersSkeleton } from "@/components/admin/customers/admin-customers-skeleton";
import {
  useAdminCustomerDetail,
  useAdminCustomersInfinite,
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

type CustomerFilter = "all" | AdminCustomer["status"];

const filters: { value: CustomerFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
];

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

function matchesSearch(customer: AdminCustomer, query: string) {
  const searchValue = query.trim().toLocaleLowerCase();
  if (!searchValue) return true;

  const textMatch = [customer.fullName, customer.email].some((value) =>
    value.toLocaleLowerCase().includes(searchValue),
  );
  const phoneSearch = searchValue.replace(/\D/g, "");
  const phoneMatch =
    phoneSearch.length > 0 &&
    (customer.phone ?? "").replace(/\D/g, "").includes(phoneSearch);

  return textMatch || phoneMatch;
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

export function AdminCustomersPage() {
  const queryResult = useAdminCustomersInfinite();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<CustomerFilter>("all");
  const [selectedCustomer, setSelectedCustomer] =
    useState<AdminCustomer | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const customers = useMemo(
    () => queryResult.data?.pages.flatMap((page) => page.items) ?? [],
    [queryResult.data],
  );
  const total = queryResult.data?.pages[0]?.total ?? null;
  const activeCustomer = selectedCustomer
    ? customers.find((customer) => customer.id === selectedCustomer.id) ??
      selectedCustomer
    : null;
  const filteredCustomers = useMemo(
    () =>
      customers.filter(
        (customer) =>
          (activeFilter === "all" || customer.status === activeFilter) &&
          matchesSearch(customer, query),
      ),
    [activeFilter, customers, query],
  );
  const isPending = queryResult.isPending;
  const hasInitialError = queryResult.isError && !queryResult.data;

  async function exportCustomers() {
    setExporting(true);
    setExportError(null);
    try {
      const response = await fetch("/api/admin/exports/customers.csv", {
        cache: "no-store",
        headers: { accept: "text/csv, application/json" },
      });

      if (!response.ok) {
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : `The customer export failed (HTTP ${response.status}). Please try again.`;
        throw new Error(message);
      }

      const csv = await response.blob();
      const url = URL.createObjectURL(csv);
      const link = document.createElement("a");
      link.href = url;
      link.download = "maqady-customers.csv";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "We couldn't export customers. Please try again.",
      );
    } finally {
      setExporting(false);
    }
  }

  if (isPending) {
    return <AdminCustomersSkeleton />;
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
            Operations <span className="text-stone-500">·</span>{" "}
            <span className="text-stone-400">
              {total === null
                ? "Customer accounts"
                : `${total.toLocaleString("en-GB")} accounts`}
            </span>
          </p>
          <h1 className="font-cinema-display mt-1 text-4xl font-bold uppercase leading-none tracking-wide text-stone-100 sm:text-5xl">
            Customers
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-400">
            Search customer accounts and review account and booking summaries.
          </p>
        </div>
        <button
          type="button"
          disabled={exporting}
          onClick={() => void exportCustomers()}
          className="inline-flex min-h-10 items-center justify-center gap-2 border border-white/[0.13] bg-[#151311] px-4 text-sm font-medium text-stone-100 transition hover:border-orange-500/60 hover:bg-orange-500/[0.08] disabled:cursor-wait disabled:opacity-60"
        >
          {exporting ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Download aria-hidden="true" className="size-4" />
          )}
          {exporting ? "Exporting" : "Export"}
        </button>
      </header>

      {exportError && (
        <p role="alert" className="mb-4 text-sm text-rose-200">
          {exportError}
        </p>
      )}

      <section className="border border-white/[0.07] bg-[#151311]">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex h-9 min-w-0 max-w-md flex-1 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-3 text-stone-400 focus-within:border-orange-400/50">
            <Search aria-hidden="true" className="size-4 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, email or phone"
              aria-label="Search customers by name, email or phone"
              className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
            />
          </label>

          <div
            role="group"
            aria-label="Filter customers by status"
            className="flex items-center gap-1"
          >
            {filters.map(({ value, label }) => {
              const isSelected = activeFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveFilter(value)}
                  className={`inline-flex min-h-9 items-center border px-3 text-xs font-medium ${
                    isSelected
                      ? "border-stone-100 bg-stone-100 text-[#100e0d]"
                      : "border-transparent text-stone-300 hover:border-white/[0.12] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="admin-data-table w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                {[
                  "Customer",
                  "Phone",
                  "Joined",
                  "Bookings",
                  "Spent",
                  "Last booking",
                  "Status",
                  "Actions",
                ].map((label) => (
                  <th key={label} scope="col" className="px-3 py-3 font-medium">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => (
                <tr
                  key={customer.id}
                  className="border-b border-white/[0.06] last:border-b-0 hover:bg-white/[0.02]"
                >
                  <td className="px-3 py-3">
                    <div className="flex min-w-52 items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-[#211d1a] text-[11px] font-semibold text-stone-200">
                        {customerInitials(customer.fullName)}
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          aria-label={`View details for ${customer.fullName}`}
                          onClick={() => setSelectedCustomer(customer)}
                          className="block max-w-full truncate text-left text-sm font-semibold text-stone-100 hover:text-orange-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
                        >
                          {customer.fullName}
                        </button>
                        <p className="truncate text-xs text-stone-400">
                          {customer.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-stone-300">
                    {customer.phone ?? "—"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-stone-300">
                    {formatMonthYear(customer.joinedAt)}
                  </td>
                  <td className="px-3 py-3 text-sm text-stone-200">
                    {customer.stats.bookings.toLocaleString("en-GB")}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-stone-200">
                    {formatSpent(customer)}
                  </td>
                  <td className="max-w-44 px-3 py-3 text-xs text-stone-300">
                    {customer.stats.lastBookingAt ? (
                      formatBookingDate(customer.stats.lastBookingAt)
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex px-2 py-1 text-[10px] font-semibold ${
                        customer.status === "active"
                          ? "bg-emerald-400/[0.12] text-emerald-300"
                          : "bg-rose-400/[0.12] text-rose-300"
                      }`}
                    >
                      {customer.status === "active" ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      aria-label={`View ${customer.fullName}`}
                      onClick={() => setSelectedCustomer(customer)}
                      className="inline-flex size-8 items-center justify-center border border-white/[0.12] text-stone-300 hover:border-white/30 hover:text-white"
                    >
                      <Eye aria-hidden="true" className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {hasInitialError ? (
          <div
            role="alert"
            className="flex min-h-48 flex-col items-center justify-center px-5 py-10 text-center"
          >
            <AlertCircle
              aria-hidden="true"
              className="size-5 text-rose-300"
            />
            <p className="mt-3 text-sm font-medium text-rose-200">
              {queryResult.error instanceof Error
                ? queryResult.error.message
                : "We couldn't load customers. Please try again."}
            </p>
            <button
              type="button"
              onClick={() => void queryResult.refetch()}
              className="mt-4 inline-flex min-h-9 items-center gap-2 border border-white/15 px-4 text-sm text-stone-100 hover:border-white/30"
            >
              <RotateCw aria-hidden="true" className="size-3.5" />
              Try again
            </button>
          </div>
        ) : !isPending && filteredCustomers.length === 0 ? (
          <div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center">
            <span className="flex size-10 items-center justify-center border border-white/[0.1] bg-white/[0.03] text-stone-400">
              <Ban aria-hidden="true" className="size-4" />
            </span>
            <p className="mt-3 text-sm font-medium text-stone-200">
              {query.trim() || activeFilter !== "all"
                ? queryResult.hasNextPage
                  ? "No matches in loaded customers"
                  : "No customers match this search"
                : "No customers found"}
            </p>
            <p className="mt-1 max-w-md text-xs leading-5 text-stone-400">
              {query.trim() || activeFilter !== "all"
                ? queryResult.hasNextPage
                  ? "Load more customers to search the remaining records."
                  : "Try another name, email, phone number, or status filter."
                : "Customer records will appear here when accounts are available."}
            </p>
          </div>
        ) : null}

        {queryResult.isFetchNextPageError && (
          <div
            role="alert"
            className="m-4 flex flex-wrap items-center justify-between gap-3 border border-rose-400/20 bg-rose-400/[0.05] p-3"
          >
            <p className="text-sm text-rose-200">
              {queryResult.error instanceof Error
                ? queryResult.error.message
                : "We couldn't load more customers."}
            </p>
            <button
              type="button"
              onClick={() => void queryResult.fetchNextPage()}
              className="inline-flex min-h-8 items-center gap-2 border border-white/15 px-3 text-xs text-stone-100 hover:border-white/30"
            >
              <RotateCw aria-hidden="true" className="size-3" />
              Retry
            </button>
          </div>
        )}

        {queryResult.hasNextPage && (
          <div className="flex justify-center border-t border-white/[0.06] p-4">
            <button
              type="button"
              disabled={queryResult.isFetchingNextPage}
              onClick={() => void queryResult.fetchNextPage()}
              className="inline-flex min-h-10 items-center gap-2 border border-white/[0.14] bg-[#100e0d] px-4 text-sm text-stone-200 hover:border-orange-400/50 hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              {queryResult.isFetchingNextPage ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : null}
              {queryResult.isFetchingNextPage
                ? "Loading customers"
                : "Load more"}
            </button>
          </div>
        )}
      </section>

      {queryResult.data && (
        <p className="mt-3 text-xs text-stone-400" aria-live="polite">
          Showing {filteredCustomers.length.toLocaleString("en-GB")} of{" "}
          {customers.length.toLocaleString("en-GB")} loaded customers ·{" "}
          {total?.toLocaleString("en-GB")} total
        </p>
      )}

      <CustomerDetailDrawer
        customer={activeCustomer}
        onClose={() => setSelectedCustomer(null)}
      />
    </div>
  );
}

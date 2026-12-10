"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus, Trash2, UserRoundPen } from "@/components/ui/icons";
import Link from "next/link";
import { useState } from "react";
import { MediaImage } from "@/components/home/media-image";
import { DataTable, useTableQuery, type TableQueryState } from "@/components/ui/data-table";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  ADMIN_PEOPLE_LIST_KEY,
  ADMIN_PEOPLE_ROLE_GROUPS,
  deleteAdminPersonFromList,
  fetchAdminPeopleRoleCounts,
  fetchAdminPeopleTablePage,
} from "@/lib/admin/people/list-queries";
import type { AdminPerson } from "@/lib/admin/people/types";

const PEOPLE_TABLE_KEY = [...ADMIN_PEOPLE_LIST_KEY, "page"] as const;

const sortOptions = [
  { value: "name", label: "Name" },
  { value: "createdAt", label: "Date added" },
];

const roleGroupOptions = ADMIN_PEOPLE_ROLE_GROUPS.map((group) => ({ value: group.value, label: group.label }));

function roleLabel(role: string) {
  return role
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function peopleColumns(onDelete: (person: AdminPerson) => void, isDeleting: boolean): ColumnDef<AdminPerson>[] {
  return [
    {
      id: "name",
      header: "Person",
      meta: { label: "Person", sortKey: "name", alwaysVisible: true, className: "min-w-64" },
      cell: ({ row }) => {
        const person = row.original;
        const href = `/admin/people/${encodeURIComponent(person.slug)}`;
        return (
          <Link href={href} aria-label={`View ${person.fullName} details`} className="group flex min-w-0 items-center gap-3">
            <span className="relative size-10 shrink-0 overflow-hidden rounded-full border border-white/[0.08] bg-[#25211e] transition group-hover:border-orange-400/70">
              {person.photo ? (
                <MediaImage
                  image={person.photo}
                  alt={`${person.fullName} portrait`}
                  className="size-full rounded-full"
                  preferredVariant="small"
                  decorative
                />
              ) : (
                <span className="font-admin-display flex size-full items-center justify-center bg-gradient-to-br from-sky-900/50 via-violet-950/40 to-orange-950/40 text-sm font-bold text-stone-100">
                  {initials(person.fullName)}
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-stone-100 group-hover:text-orange-200">
                {person.fullName}
              </span>
              {person.birthYear !== null && (
                <span className="mt-0.5 block text-[10px] text-stone-500">Born {person.birthYear}</span>
              )}
            </span>
          </Link>
        );
      },
    },
    {
      id: "roles",
      header: "Roles",
      meta: { label: "Roles", className: "min-w-40" },
      cell: ({ row }) =>
        row.original.roles.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {row.original.roles.map((role) => (
              <span
                key={role}
                className="inline-flex h-5 items-center border border-white/[0.1] px-1.5 text-[10px] leading-none text-stone-300"
              >
                {roleLabel(role)}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-[10px] text-stone-500">No roles</span>
        ),
    },
    {
      id: "credits",
      header: "Credits",
      meta: { label: "Credits", className: "text-center" },
      cell: ({ row }) => <span className="text-xs tabular-nums text-stone-300">{row.original.creditCount}</span>,
    },
    {
      id: "knownFor",
      header: "Known for",
      meta: { label: "Known for", className: "min-w-56 max-w-80 whitespace-normal" },
      cell: ({ row }) => (
        <span className="line-clamp-2 text-xs text-stone-400">
          {row.original.knownFor.map((movie) => movie.title).join(" · ") || "—"}
        </span>
      ),
    },
    {
      id: "birthPlace",
      header: "Birthplace",
      meta: { label: "Birthplace", className: "min-w-32" },
      cell: ({ row }) => <span className="text-xs text-stone-400">{row.original.birthPlace ?? "—"}</span>,
    },
    {
      id: "actions",
      header: () => <span className="block text-right">Actions</span>,
      meta: { label: "Actions", alwaysVisible: true },
      cell: ({ row }) => {
        const person = row.original;
        return (
          <div className="flex justify-end gap-1.5">
            <Link
              href={`/admin/people/${encodeURIComponent(person.slug)}`}
              className="inline-flex min-h-8 items-center justify-center gap-1.5 border border-white/[0.12] px-2.5 text-xs text-stone-200 hover:border-orange-400/50 hover:text-white"
            >
              <UserRoundPen aria-hidden="true" className="size-3.5" />
              Edit
            </Link>
            <button
              type="button"
              onClick={() => onDelete(person)}
              disabled={isDeleting}
              title={`Permanently delete ${person.fullName}`}
              aria-label={`Delete ${person.fullName}`}
              className="inline-flex size-8 items-center justify-center border border-red-400/30 text-red-300 transition hover:border-red-400/70 hover:bg-red-400/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        );
      },
    },
  ];
}

export function AdminPeopleDirectory() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const table = useTableQuery({
    queryKey: PEOPLE_TABLE_KEY,
    fetchPage: fetchAdminPeopleTablePage,
    initial: { sort: "name", order: "asc" },
  });
  const roleCounts = useQuery({
    queryKey: [...ADMIN_PEOPLE_LIST_KEY, "role-counts", table.requestState.q],
    queryFn: ({ signal }) => fetchAdminPeopleRoleCounts(table.requestState.q, signal),
    placeholderData: keepPreviousData,
  });
  // The key is made once per delete request, so a retry after a lost answer can't delete twice.
  const [deleteRequest, setDeleteRequest] = useState<{ person: AdminPerson; key: string } | null>(null);
  const personToDelete = deleteRequest?.person ?? null;

  const remove = useMutation({
    mutationFn: ({ personId, key }: { personId: number; key: string }) => deleteAdminPersonFromList(personId, key),
    onSuccess: (_, { personId }) => {
      const person = personToDelete;
      setDeleteRequest(null);
      void queryClient.invalidateQueries({ queryKey: ADMIN_PEOPLE_LIST_KEY });
      showToast({
        title: "Person deleted",
        message: `${person?.id === personId ? person.fullName : "The person"} was permanently deleted.`,
        variant: "success",
      });
    },
  });

  const activeGroup = table.state.filters.roleGroup ?? "";

  function requestDelete(person: AdminPerson) {
    setDeleteRequest({ person, key: crypto.randomUUID() });
    remove.reset();
  }

  function closeDeleteDialog() {
    if (remove.isPending) return;
    setDeleteRequest(null);
    remove.reset();
  }

  function confirmDelete() {
    if (!deleteRequest || remove.isPending) return;
    remove.mutate({ personId: deleteRequest.person.id, key: deleteRequest.key });
  }

  function changeGroup(roleGroup: string) {
    table.setState({ ...table.state, filters: { ...table.state.filters, roleGroup } } satisfies TableQueryState);
  }

  const counts = roleCounts.data;
  const groupTabs = [
    { value: "", label: "All", count: counts?.all },
    ...ADMIN_PEOPLE_ROLE_GROUPS.map((group) => ({ value: group.value, label: group.label, count: counts?.[group.countKey] })),
  ];

  return (
    <section className="mx-auto w-full max-w-[1600px] space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-orange-300">Catalog · Actors &amp; crew</p>
          <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
            People
          </h1>
          <p className="mt-2 text-sm text-stone-400">
            {table.isLoading ? "Loading the directory…" : `${table.total.toLocaleString("en-US")} people match`}
          </p>
        </div>
        <Link
          href="/admin/people/new"
          className="inline-flex min-h-10 items-center justify-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-accent"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add person
        </Link>
      </div>

      <div className="flex w-fit max-w-full min-w-0 overflow-x-auto border border-white/[0.2]" role="group" aria-label="Filter people by role">
        {groupTabs.map((tab) => (
          <button
            key={tab.value || "all"}
            type="button"
            onClick={() => changeGroup(tab.value)}
            aria-pressed={activeGroup === tab.value}
            className={`min-h-11 shrink-0 border-0 px-4 text-xs font-semibold transition ${
              activeGroup === tab.value ? "bg-[#f4f0e9] text-[#171411]" : "bg-transparent text-stone-100 hover:bg-white/[0.06]"
            }`}
          >
            {tab.label}
            <span className={`ml-1 text-[10px] ${activeGroup === tab.value ? "text-stone-600" : "text-stone-400"}`}>
              {tab.count ?? "—"}
            </span>
          </button>
        ))}
      </div>
      {roleCounts.isError && (
        <p role="alert" className="text-xs text-red-300">
          {roleCounts.error.message}
        </p>
      )}

      <DataTable
        caption="People directory"
        storageKey="admin-people"
        columns={peopleColumns(requestDelete, remove.isPending)}
        rows={table.rows}
        total={table.total}
        pageCount={table.pageCount}
        state={table.state}
        onStateChange={table.setState}
        toolbar={{
          search: { placeholder: "Search people by name" },
          filters: [{ id: "roleGroup", label: "Role", options: roleGroupOptions }],
          sortOptions,
        }}
        isLoading={table.isLoading}
        isFetching={table.isFetching}
        error={table.error}
        onRetry={table.refetch}
        getRowId={(person) => String(person.id)}
        emptyMessage={
          table.state.q || activeGroup ? "No people match this name or role." : "No people are available yet."
        }
      />

      <ConfirmationDialog
        open={Boolean(personToDelete)}
        onClose={closeDeleteDialog}
        onConfirm={confirmDelete}
        title="Delete person?"
        description={
          personToDelete
            ? `This will permanently delete ${personToDelete.fullName}. This action cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Delete person"
        cancelLabel="Cancel"
        intent="danger"
        pending={remove.isPending}
      >
        {remove.error && (
          <p role="alert" className="border border-red-400/20 bg-red-500/[0.06] px-3 py-2 text-sm text-red-100">
            {remove.error.message}
          </p>
        )}
      </ConfirmationDialog>
    </section>
  );
}

"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RotateCw, Trash2, UserRoundPen } from "@/components/ui/icons";
import Link from "next/link";
import { useState } from "react";
import { MediaImage } from "@/components/home/media-image";
import { useTableQuery, type DataTableToolbar, type TableQueryState } from "@/components/ui/data-table";
import { toolbarButton } from "@/components/ui/data-table/styles";
import { PeopleGridPager, PeopleGridToolbar } from "@/components/admin/people/admin-people-grid-controls";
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
const PEOPLE_PAGE_SIZE = 24;

const sortOptions = [
  { value: "name", label: "Name" },
  { value: "createdAt", label: "Date added" },
];

const roleGroupOptions = ADMIN_PEOPLE_ROLE_GROUPS.map((group) => ({ value: group.value, label: group.label }));

const toolbar: DataTableToolbar = {
  search: { placeholder: "Search people by name" },
  filters: [{ id: "roleGroup", label: "Role", options: roleGroupOptions }],
  sortOptions,
};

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

function PersonCard({
  person,
  onDelete,
  isDeleting,
}: {
  person: AdminPerson;
  onDelete: (person: AdminPerson) => void;
  isDeleting: boolean;
}) {
  const href = `/admin/people/${encodeURIComponent(person.slug)}`;
  return (
    <article className="group flex min-w-0 flex-col items-center border border-white/[0.08] bg-[#151311] p-4 text-center transition hover:border-white/[0.18] hover:bg-[#1a1714]">
      <Link
        href={href}
        aria-label={`View ${person.fullName} details`}
        className="relative mb-3 size-[72px] shrink-0 overflow-hidden rounded-full border border-white/[0.08] bg-[#25211e] transition hover:border-orange-400/70 group-hover:border-orange-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
      >
        {person.photo ? (
          <MediaImage
            image={person.photo}
            alt={`${person.fullName} portrait`}
            className="size-full rounded-full"
            preferredVariant="small"
            decorative
          />
        ) : (
          <span className="font-admin-display flex size-full items-center justify-center bg-gradient-to-br from-sky-900/50 via-violet-950/40 to-orange-950/40 text-xl font-bold text-stone-100">
            {initials(person.fullName)}
          </span>
        )}
      </Link>
      <h2 className="w-full truncate text-sm font-semibold text-stone-100">
        <Link
          href={href}
          className="hover:text-orange-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-400"
        >
          {person.fullName}
        </Link>
      </h2>
      {person.birthYear !== null && <p className="mt-0.5 text-[10px] text-stone-500">Born {person.birthYear}</p>}
      <div className="mt-2 flex min-h-6 w-full flex-wrap content-center items-center justify-center gap-1">
        {person.roles.length > 0 ? (
          person.roles.map((role) => (
            <span
              key={role}
              className="inline-flex h-5 items-center justify-center border border-white/[0.1] px-1.5 text-center text-[10px] leading-none text-stone-300"
            >
              {roleLabel(role)}
            </span>
          ))
        ) : (
          <span className="text-[10px] text-stone-500">No roles</span>
        )}
      </div>
      <p className="mt-2 text-[10px] text-stone-500">
        {person.birthPlace ? `${person.birthPlace} · ` : ""}
        {person.creditCount} {person.creditCount === 1 ? "credit" : "credits"}
      </p>
      {person.knownFor.length > 0 && (
        <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-stone-500">
          {person.knownFor.map((movie) => movie.title).join(" · ")}
        </p>
      )}
      <div className="mt-auto grid w-full grid-cols-[1fr_auto] gap-1.5 pt-4">
        <Link
          href={href}
          className="inline-flex min-h-9 items-center justify-center gap-1.5 border border-white/[0.12] px-2 text-xs text-stone-200 hover:border-orange-400/50 hover:text-white"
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
          className="inline-flex size-9 items-center justify-center border border-red-400/30 text-red-300 transition hover:border-red-400/70 hover:bg-red-400/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
        </button>
      </div>
    </article>
  );
}

const gridClass = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

export function AdminPeopleDirectory() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const table = useTableQuery({
    queryKey: PEOPLE_TABLE_KEY,
    fetchPage: fetchAdminPeopleTablePage,
    initial: { sort: "name", order: "asc", pageSize: PEOPLE_PAGE_SIZE },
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

      <div className="min-w-0 space-y-3">
        <PeopleGridToolbar
          state={table.state}
          onStateChange={table.setState}
          toolbar={toolbar}
          isFetching={table.isFetching && !table.isLoading}
        />

        {table.isLoading ? (
          <div className={gridClass} aria-busy="true" aria-label="Loading people">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="flex h-64 flex-col items-center border border-white/[0.06] bg-[#151311] p-4">
                <div className="size-[72px] animate-pulse rounded-full bg-white/[0.06]" />
                <div className="mt-4 h-3.5 w-2/3 animate-pulse bg-white/[0.06]" />
                <div className="mt-3 h-4 w-1/3 animate-pulse bg-white/[0.04]" />
                <div className="mt-3 h-3 w-1/2 animate-pulse bg-white/[0.04]" />
                <div className="mt-auto h-9 w-full animate-pulse bg-white/[0.04]" />
              </div>
            ))}
          </div>
        ) : table.error ? (
          <div className="border border-red-400/20 bg-red-500/[0.06] px-5 py-10 text-center">
            <p role="alert" className="text-sm text-rose-300">
              {table.error.message}
            </p>
            <button type="button" onClick={table.refetch} className={`${toolbarButton} mt-3`}>
              <RotateCw aria-hidden="true" className="size-4" />
              Try again
            </button>
          </div>
        ) : table.rows.length === 0 ? (
          <div className="border border-white/[0.08] bg-[#151311] px-5 py-12 text-center">
            <p className="text-sm font-medium text-stone-200">
              {table.state.q || activeGroup ? "No people match this name or role." : "No people are available yet."}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {table.state.q || activeGroup ? "Try another name or role filter." : "Add a person to start the directory."}
            </p>
          </div>
        ) : (
          <div className={`${gridClass} transition-opacity ${table.isFetching ? "opacity-60" : ""}`}>
            {table.rows.map((person) => (
              <PersonCard key={person.id} person={person} onDelete={requestDelete} isDeleting={remove.isPending} />
            ))}
          </div>
        )}

        {!table.isLoading && !table.error && (
          <PeopleGridPager
            state={table.state}
            onStateChange={table.setState}
            pageCount={table.pageCount}
            total={table.total}
          />
        )}
      </div>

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

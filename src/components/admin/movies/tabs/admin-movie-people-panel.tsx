"use client";

import { Plus, Search, UserPlus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import {
  createLocalAdminMovieCredit,
  replaceAdminMovieCredits,
} from "@/lib/admin/movies/editor-state";
import { adminMoviePeopleSuggestions } from "@/lib/admin/movies/people";
import { adminMovieCreditRoleOptions } from "@/lib/admin/movies/queries";
import type {
  AdminMovieCreditRole,
  AdminMovieEditorState,
} from "@/lib/admin/movies/types";
import {
  AdminMovieField,
  AdminMovieSectionHeading,
  adminMovieInputClassName,
} from "../admin-movie-form-controls";

export function AdminMoviePeoplePanel({
  movie,
  onChange,
}: {
  movie: AdminMovieEditorState;
  onChange: (movie: AdminMovieEditorState) => void;
}) {
  const [search, setSearch] = useState("");
  const [createPersonOpen, setCreatePersonOpen] = useState(false);
  const [newPersonName, setNewPersonName] = useState("");
  const [newPersonRole, setNewPersonRole] =
    useState<AdminMovieCreditRole>("Actor");

  const people = useMemo(() => {
    if (movie.dataAvailability === "catalog-only") return [];
    const query = search.trim().toLocaleLowerCase();
    return adminMoviePeopleSuggestions.filter(
      (person) =>
        !movie.credits.some(
          (credit) =>
            credit.person.toLocaleLowerCase() ===
            person.name.toLocaleLowerCase(),
        ) &&
        (!query || person.name.toLocaleLowerCase().includes(query)),
    );
  }, [movie.credits, movie.dataAvailability, search]);

  function addPerson(name: string, roles: AdminMovieCreditRole[]) {
    if (
      movie.credits.some(
        (credit) =>
          credit.person.toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
    ) {
      return;
    }

    onChange(
      replaceAdminMovieCredits(movie, [
        ...movie.credits,
        createLocalAdminMovieCredit(name, roles),
      ]),
    );
  }

  function createPerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newPersonName.trim();
    if (!name) return;
    addPerson(name, [newPersonRole]);
    setNewPersonName("");
    setCreatePersonOpen(false);
  }

  return (
    <aside className="border border-white/[0.08] bg-[#151311]">
      <div className="border-b border-white/[0.07] p-4">
        <AdminMovieSectionHeading
          title={
            movie.dataAvailability === "catalog-only"
              ? "Add local person"
              : "Add from people"
          }
        />
        {movie.dataAvailability === "catalog-only" ? (
          <p className="text-xs leading-5 text-stone-500">
            The people directory is not available here. New entries below are
            local previews.
          </p>
        ) : (
          <label className="flex h-9 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-2.5 text-stone-500">
            <Search aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="sr-only">Search people</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search actors and crew"
              className="min-w-0 flex-1 bg-transparent text-xs text-stone-100 outline-none placeholder:text-stone-600"
            />
          </label>
        )}
      </div>
      <ul className="max-h-[420px] divide-y divide-white/[0.06] overflow-y-auto">
        {people.map((person) => (
          <li
            key={person.name}
            className="flex items-center gap-2.5 px-4 py-3"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-300/25 to-slate-400/15 text-[9px] font-semibold text-stone-200">
              {person.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0))
                .join("")
                .toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-stone-200">
                {person.name}
              </span>
              <span className="block text-[10px] text-stone-500">
                {person.roles.join(", ")}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Add ${person.name}`}
              onClick={() => addPerson(person.name, person.roles)}
              className="inline-flex size-7 shrink-0 items-center justify-center border border-white/[0.1] text-orange-300 hover:border-orange-400/40 hover:bg-orange-500/[0.08]"
            >
              <Plus aria-hidden="true" className="size-3.5" />
            </button>
          </li>
        ))}
        {people.length === 0 && (
          <li className="px-4 py-7 text-center text-xs text-stone-500">
            {movie.dataAvailability === "catalog-only"
              ? "People directory unavailable."
              : "No matching people available."}
          </li>
        )}
      </ul>
      <div className="border-t border-white/[0.07] p-3">
        {createPersonOpen ? (
          <form onSubmit={createPerson} className="space-y-3">
            <AdminMovieField label="Person name">
              <input
                autoFocus
                required
                value={newPersonName}
                onChange={(event) => setNewPersonName(event.target.value)}
                className={`${adminMovieInputClassName} min-h-9`}
                placeholder="Full name"
              />
            </AdminMovieField>
            <AdminMovieField label="Primary role">
              <select
                value={newPersonRole}
                onChange={(event) => {
                  const selectedRole = adminMovieCreditRoleOptions.find(
                    (role) => role === event.target.value,
                  );
                  if (selectedRole) setNewPersonRole(selectedRole);
                }}
                className={`${adminMovieInputClassName} min-h-9`}
              >
                {adminMovieCreditRoleOptions.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </AdminMovieField>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreatePersonOpen(false)}
                className="min-h-8 border border-white/[0.12] px-3 text-xs text-stone-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex min-h-8 items-center gap-1.5 bg-primary px-3 text-xs font-semibold text-primary-foreground"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                Add person
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setCreatePersonOpen(true)}
            className="inline-flex min-h-9 w-full items-center justify-center gap-2 border border-dashed border-white/[0.13] text-xs text-stone-300 hover:border-orange-400/50 hover:text-white"
          >
            <UserPlus aria-hidden="true" className="size-3.5" />
            Create a new person
          </button>
        )}
      </div>
    </aside>
  );
}

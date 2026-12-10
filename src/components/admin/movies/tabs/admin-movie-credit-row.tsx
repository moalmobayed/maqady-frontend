"use client";

import { ArrowDown, ArrowUp, X } from "@/components/ui/icons";
import { adminMovieCreditRoleOptions } from "@/lib/admin/movies/queries";
import type {
  AdminMovieCredit,
  AdminMovieCreditRole,
} from "@/lib/admin/movies/types";
import { adminMovieInputClassName } from "../admin-movie-form-controls";

export function AdminMovieCreditRow({
  credit,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  credit: AdminMovieCredit;
  index: number;
  count: number;
  onChange: (credit: AdminMovieCredit) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}) {
  function toggleRole(role: AdminMovieCreditRole) {
    const selected = credit.roles.includes(role);
    onChange({
      ...credit,
      roles: selected
        ? credit.roles.length > 1
          ? credit.roles.filter((itemRole) => itemRole !== role)
          : credit.roles
        : [...credit.roles, role],
    });
  }

  return (
    <li className="p-3 sm:px-4 sm:py-3">
      <div className="grid gap-2 sm:grid-cols-[30px_minmax(130px,0.8fr)_minmax(160px,1fr)_auto_30px] sm:items-center">
        <div className="flex items-center gap-1 text-[10px] text-stone-500 sm:flex-col">
          <button
            type="button"
            aria-label={`Move ${credit.person} up`}
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="inline-flex size-5 items-center justify-center hover:text-white disabled:opacity-30"
          >
            <ArrowUp aria-hidden="true" className="size-3" />
          </button>
          <span>{index + 1}</span>
          <button
            type="button"
            aria-label={`Move ${credit.person} down`}
            disabled={index === count - 1}
            onClick={() => onMove(1)}
            className="inline-flex size-5 items-center justify-center hover:text-white disabled:opacity-30"
          >
            <ArrowDown aria-hidden="true" className="size-3" />
          </button>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-300/30 to-violet-500/20 text-[10px] font-semibold text-stone-200">
            {credit.person
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part.charAt(0))
              .join("")
              .toUpperCase()}
          </span>
          <span className="truncate text-xs font-medium text-stone-200">
            {credit.person}
          </span>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1">
          {adminMovieCreditRoleOptions.map((role) => {
            const selected = credit.roles.includes(role);
            return (
              <button
                key={role}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleRole(role)}
                className={`min-h-7 border px-2 text-[9px] transition ${
                  selected
                    ? "border-stone-200 bg-stone-100 text-[#17120f]"
                    : "border-white/[0.1] text-stone-500 hover:text-stone-200"
                }`}
              >
                {role}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label={`Remove ${credit.person} from credits`}
          onClick={onRemove}
          className="inline-flex size-7 items-center justify-center border border-white/[0.1] text-stone-500 hover:border-red-400/40 hover:text-red-300"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
        {credit.roles.includes("Actor") && (
          <div className="sm:col-start-2 sm:col-end-4">
            <input
              aria-label={`Character name for ${credit.person}`}
              value={credit.characterName}
              onChange={(event) =>
                onChange({ ...credit, characterName: event.target.value })
              }
              placeholder="Character name"
              className={`${adminMovieInputClassName} min-h-8 text-xs`}
            />
          </div>
        )}
      </div>
    </li>
  );
}

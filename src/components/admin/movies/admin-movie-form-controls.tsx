import type { ReactNode } from "react";

export function AdminMovieField({
  label,
  children,
  className = "",
  hint,
  error,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  hint?: string;
  error?: string;
}) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-stone-300">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-stone-500">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-[11px] text-red-300">
          {error}
        </span>
      )}
    </label>
  );
}

export const adminMovieInputClassName =
  "min-h-10 w-full border border-white/[0.12] bg-[#100e0d] px-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-orange-400/70";

export const adminMovieTextareaClassName =
  "min-h-28 w-full resize-y border border-white/[0.12] bg-[#100e0d] px-3 py-2.5 text-sm leading-6 text-stone-100 outline-none transition placeholder:text-stone-600 focus:border-orange-400/70";

export function AdminMovieSectionHeading({
  title,
  aside,
}: {
  title: string;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-admin-display text-xl font-semibold uppercase tracking-wide text-stone-100">
        {title}
      </h2>
      {aside}
    </div>
  );
}

export function AdminMovieToggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`relative mt-0.5 h-5 w-9 shrink-0 border transition ${
          checked
            ? "border-orange-400 bg-orange-500/20"
            : "border-white/20 bg-white/[0.04]"
        } after:absolute after:top-0.5 after:size-3.5 after:transition-all ${
          checked ? "after:left-[18px] after:bg-orange-300" : "after:left-0.5 after:bg-stone-300"
        } peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-orange-300`}
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-stone-200">{label}</span>
        {description && (
          <span className="mt-1 block text-xs leading-5 text-stone-500">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

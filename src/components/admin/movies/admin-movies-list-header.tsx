import { Plus } from "@/components/ui/icons";
import Link from "next/link";

export function AdminMoviesListHeader({ total }: { total: number | null }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-orange-300">
          Catalog
        </p>
        <h1 className="font-admin-display mt-1 text-5xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-6xl">
          Movies
        </h1>
        <p className="mt-2 text-sm text-stone-400">
          {total === null ? "Loading catalog…" : `${total} titles in the catalog`}
        </p>
      </div>
      <Link
        href="/admin/movies/new"
        className="inline-flex min-h-10 items-center justify-center gap-2 bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-accent"
      >
        <Plus aria-hidden="true" className="size-4" />
        Add movie
      </Link>
    </div>
  );
}

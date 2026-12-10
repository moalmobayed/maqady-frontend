"use client";

import { Activity, LoaderCircle, RotateCw } from "@/components/ui/icons";
import { AdminActivityLogSkeleton } from "@/components/admin/activity/admin-activity-log-skeleton";
import { AdminActivityTable } from "@/components/admin/activity/admin-activity-table";
import { useAdminActivityInfinite } from "@/lib/admin/activity/queries";

export function AdminActivityLog() {
  const query = useAdminActivityInfinite();

  if (query.isPending) {
    return <AdminActivityLogSkeleton />;
  }

  if (!query.data) {
    return (
      <div className="mx-auto max-w-xl border border-rose-400/20 bg-rose-400/[0.05] p-6 text-center">
        <p role="alert" className="text-sm text-rose-200">
          {query.error instanceof Error
            ? query.error.message
            : "We couldn't load the activity log. Please try again."}
        </p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="mt-4 inline-flex min-h-9 items-center gap-2 border border-white/15 px-4 py-2 text-sm text-stone-100 hover:border-white/30"
        >
          <RotateCw aria-hidden="true" className="size-3.5" />
          Try again
        </button>
      </div>
    );
  }

  const entries = query.data.pages.flatMap((page) => page.items);
  const total = query.data.pages[0]?.total ?? 0;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
            Admin workspace
          </p>
          <h1 className="font-cinema-display mt-2 text-4xl font-bold uppercase tracking-wide text-stone-100 sm:text-5xl">
            Activity log
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-400">
            Review recent actions across your cinema operations.
          </p>
        </div>
        <div className="flex min-h-14 items-center gap-4 border border-white/[0.08] bg-[#151311] px-5">
          <Activity aria-hidden="true" className="size-5 text-orange-300" />
          <div>
            <p className="font-sans text-2xl font-semibold leading-none tracking-tight tabular-nums text-stone-100">
              {total.toLocaleString("en-GB")}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.15em] text-stone-400">
              Total events
            </p>
          </div>
        </div>
      </header>

      <section className="min-w-0 border border-white/[0.07] bg-[#151311]">
        <header className="flex min-h-11 items-center justify-between gap-3 border-b border-white/[0.06] px-4 sm:px-5">
          <h2 className="font-admin-display text-[21px] font-semibold uppercase tracking-wide text-stone-100">
            Recent activity
          </h2>
          <span className="text-xs text-stone-400">
            Showing {entries.length.toLocaleString("en-GB")} of{" "}
            {total.toLocaleString("en-GB")}
          </span>
        </header>
        <div className="p-4 sm:p-5">
          {entries.length ? (
            <AdminActivityTable entries={entries} />
          ) : (
            <div className="border border-white/[0.06] bg-[#100e0d] px-5 py-12 text-center">
              <Activity
                aria-hidden="true"
                className="mx-auto size-6 text-stone-500"
              />
              <p className="mt-3 text-sm font-medium text-stone-200">
                No activity yet
              </p>
              <p className="mt-1 text-sm text-stone-400">
                Events will appear here as actions are recorded.
              </p>
            </div>
          )}

          {query.isFetchNextPageError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-rose-400/20 bg-rose-400/[0.05] p-3"
            >
              <p className="text-sm text-rose-200">
                {query.error instanceof Error
                  ? query.error.message
                  : "We couldn't load more activity."}
              </p>
              <button
                type="button"
                onClick={() => void query.fetchNextPage()}
                className="inline-flex min-h-8 items-center gap-2 border border-white/15 px-3 text-xs text-stone-100 hover:border-white/30"
              >
                <RotateCw aria-hidden="true" className="size-3" />
                Retry
              </button>
            </div>
          )}

          {query.hasNextPage && (
            <div className="mt-5 flex justify-center border-t border-white/[0.06] pt-4">
              <button
                type="button"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
                className="inline-flex min-h-10 items-center gap-2 border border-white/[0.14] bg-[#100e0d] px-4 text-sm text-stone-200 hover:border-orange-400/50 hover:text-white disabled:cursor-wait disabled:opacity-60"
              >
                {query.isFetchingNextPage ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : null}
                {query.isFetchingNextPage ? "Loading activity" : "Load more"}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

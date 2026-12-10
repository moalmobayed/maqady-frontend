"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "@/components/ui/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/toast-provider";
import { AdminApiError, theatersApi } from "@/lib/admin/theaters/api";
import type { Theater } from "@/lib/admin/theaters/types";
import { TheaterHallsTab } from "./theater-halls-tab";
import { TheaterOverviewTab } from "./theater-overview-tab";
import {
  ContactsTab,
  FacilitiesTab,
  HoursTab,
  LocationTab,
  PricingTab,
} from "./theater-settings-tabs";
import { AdminEditorTabs } from "@/components/admin/admin-editor-tabs";
import { THEATER_TABS, TheaterEditorHeader, tabFrom, type TheaterEditorTab } from "./theater-editor-chrome";
import { ErrorBlock, LoadingBlock, Switch, TheaterStatusBadge } from "./theater-ui";
import { THEATERS_KEY } from "./theaters-list";

export const primaryAction =
  "inline-flex min-h-12 items-center justify-center gap-2 bg-primary px-5 text-sm font-bold text-primary-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50";

const BLOCKER_LABELS: Record<string, string> = {
  prices: "default prices (Pricing tab)",
  hours: "weekly hours for all seven days (Opening hours tab)",
  active_hall: "at least one hall in use (Halls tab)",
};

export const theaterKey = (id: number) => ["admin", "theater", id] as const;

export function TheaterDetail({ theaterId }: { theaterId: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab");
  const tab = tabFrom(THEATER_TABS, requested);
  const theater = useQuery({ queryKey: theaterKey(theaterId), queryFn: () => theatersApi.get(theaterId) });

  if (theater.isPending) return <LoadingBlock rows={8} />;
  if (theater.isError) {
    return (
      <ErrorBlock
        message={
          theater.error instanceof AdminApiError && theater.error.status === 404
            ? "This theater doesn't exist."
            : theater.error.message
        }
        onRetry={() => void theater.refetch()}
      />
    );
  }
  const data = theater.data;

  const counts: Partial<Record<TheaterEditorTab, number>> = {
    contacts: data.phones.length,
    facilities: data.facilities.length,
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-4 pb-28">
      <TheaterEditorHeader
        title={data.name}
        meta={
          <>
            <TheaterStatusBadge status={data.status} />
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-3" />
              {data.address}, {data.district}, {data.city}
            </span>
          </>
        }
        aside={<SellingControl theater={data} />}
      />

      <AdminEditorTabs
        tabs={THEATER_TABS}
        activeTab={tab}
        counts={counts}
        onChange={(next) => router.replace(`${pathname}?tab=${next}`, { scroll: false })}
        label="Theater settings"
        idPrefix="theater-tab"
        panelId="theater-tab-panel"
      />

      <div
        id="theater-tab-panel"
        role="tabpanel"
        aria-labelledby={`theater-tab-${tab}`}
        tabIndex={0}
        className="flex min-w-0 flex-col gap-5 outline-none"
      >
        {tab === "overview" && <TheaterOverviewTab theater={data} />}
        {tab === "location" && <LocationTab key={data.updatedAt} theater={data} />}
        {tab === "hours" && <HoursTab key={data.updatedAt} theater={data} />}
        {tab === "contacts" && <ContactsTab key={data.updatedAt} theater={data} />}
        {tab === "facilities" && <FacilitiesTab key={data.updatedAt} theater={data} />}
        {tab === "halls" && <TheaterHallsTab theater={data} />}
        {tab === "pricing" && <PricingTab key={data.updatedAt} theater={data} />}
      </div>
    </div>
  );
}

/** Writes a theater change and puts the answer in the cache. */
export function useTheaterWrite(theater: Theater) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  return useMutation({
    mutationFn: (write: () => Promise<Theater | void>) => write(),
    onSuccess: async (result) => {
      if (result) queryClient.setQueryData(theaterKey(theater.id), result);
      else await queryClient.invalidateQueries({ queryKey: theaterKey(theater.id) });
      void queryClient.invalidateQueries({ queryKey: THEATERS_KEY });
      showToast({
        title: "Saved",
        message: `${theater.name} saved. Changes are live on the website.`,
        variant: "success",
      });
    },
    onError: (error) =>
      showToast({ title: "Not saved", message: error.message, variant: "error" }),
  });
}

function SellingControl({ theater }: { theater: Theater }) {
  const write = useTheaterWrite(theater);

  if (theater.status === "draft") {
    const blockers = theater.publishBlockers;
    return (
      <div className="flex max-w-md flex-col items-end gap-2">
        <button
          type="button"
          disabled={blockers.length > 0 || write.isPending}
          onClick={() => write.mutate(() => theatersApi.update(theater.id, { status: "active" }))}
          className={primaryAction}
        >
          {write.isPending ? "Publishing…" : "Publish theater"}
        </button>
        {blockers.length > 0 && (
          <p className="text-right text-xs text-amber-200">
            Draft · still needs {blockers.map((key) => BLOCKER_LABELS[key] ?? key).join(", ")}
          </p>
        )}
      </div>
    );
  }

  const selling = theater.status === "active";
  return (
    <span className="flex min-h-12 items-center gap-3 border border-white/[0.14] bg-[#151311] px-4 text-sm font-semibold text-stone-100">
      <Switch
        checked={selling}
        disabled={write.isPending}
        label="Sell tickets online and at the box office"
        onChange={(next) =>
          write.mutate(() =>
            theatersApi.update(theater.id, { status: next ? "active" : "sales_paused" }),
          )
        }
      />
      {selling ? "Selling tickets" : "Sales paused"}
    </span>
  );
}

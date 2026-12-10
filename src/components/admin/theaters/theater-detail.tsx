"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Armchair,
  Banknote,
  Clock,
  Gauge,
  MapPin,
  Phone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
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
import { ErrorBlock, LoadingBlock, PageTitle, Switch, primaryButton } from "./theater-ui";
import { THEATERS_KEY } from "./theaters-list";

const TABS = [
  { key: "overview", label: "Overview", icon: Gauge },
  { key: "location", label: "Location", icon: MapPin },
  { key: "hours", label: "Opening hours", icon: Clock },
  { key: "contacts", label: "Contacts", icon: Phone },
  { key: "facilities", label: "Facilities", icon: Sparkles },
  { key: "halls", label: "Halls", icon: Armchair },
  { key: "pricing", label: "Pricing", icon: Banknote },
] as const satisfies readonly { key: string; label: string; icon: LucideIcon }[];
type TabKey = (typeof TABS)[number]["key"];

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
  const tab: TabKey = TABS.some((entry) => entry.key === requested) ? (requested as TabKey) : "overview";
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

  return (
    <div className="flex flex-col gap-[22px] pb-28">
      <PageTitle
        back={{ href: "/admin/theaters", label: "Theaters" }}
        title={data.name}
        subtitle={
          <span className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-[15px]" />
            {data.address}, {data.district}, {data.city}
          </span>
        }
        aside={<SellingControl theater={data} />}
      />

      <div
        role="tablist"
        aria-label="Theater settings"
        className="flex overflow-x-auto border-b border-white/10 [scrollbar-width:none]"
      >
        {TABS.map(({ key, label, icon: Icon }) => {
          const selected = key === tab;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => router.replace(`${pathname}?tab=${key}`, { scroll: false })}
              className={`flex h-12 shrink-0 items-center gap-2 border-0 border-b-[3px] border-solid bg-transparent px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                selected ? "text-stone-100" : "text-stone-400 hover:text-stone-200"
              }`}
              style={{ borderBottomColor: selected ? "#F2601E" : "transparent" }}
            >
              <Icon aria-hidden="true" className="size-[15px]" />
              {label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="flex flex-col gap-5">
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
          className={primaryButton}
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
    <span className="flex h-12 items-center gap-3 border border-white/[0.16] px-4 text-sm font-semibold text-stone-100">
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

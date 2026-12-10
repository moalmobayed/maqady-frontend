"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, Minus, Plus } from "@/components/ui/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AdminEditorTabs } from "@/components/admin/admin-editor-tabs";
import { AdminUnsavedBar } from "@/components/admin/admin-unsaved-bar";
import { useToast } from "@/components/ui/toast-provider";
import { hallsApi, theatersApi } from "@/lib/admin/theaters/api";
import type { Facility, Theater } from "@/lib/admin/theaters/types";
import { NEW_THEATER_TABS, TheaterEditorHeader, tabFrom, type TheaterEditorTab } from "./theater-editor-chrome";
import {
  ContactsEditor,
  EMPTY_CONTACTS,
  EMPTY_LOCATION,
  EMPTY_PRICES,
  FacilitiesEditor,
  LocationEditor,
  PricesEditor,
  TheaterPanel,
  WeeklyHoursEditor,
  blankToNull,
  defaultWeek,
  firstError,
  locationErrorsOf,
  orderedFacilities,
  phonesInput,
  pricesBlank,
  pricesInput,
  pricesValid,
  sameValue,
  weekInput,
  type ContactsForm,
  type LocationForm,
  type PricesForm,
  type WeekForm,
} from "./theater-form-sections";
import { THEATERS_KEY } from "./theaters-list";

const SEATS_PER_NEW_HALL = 12 * 16;
const MAX_NEW_HALLS = 16;

type Draft = {
  location: LocationForm;
  days: WeekForm;
  contacts: ContactsForm;
  facilities: Facility[];
  halls: number;
  prices: PricesForm;
};

const EMPTY_DRAFT: Draft = {
  location: EMPTY_LOCATION,
  days: defaultWeek(),
  contacts: EMPTY_CONTACTS,
  facilities: [],
  halls: 6,
  prices: EMPTY_PRICES,
};

const STEP_LABELS: Record<string, string> = {
  hours: "opening hours",
  phones: "phone numbers",
  facilities: "facilities",
  prices: "prices",
  halls: "halls",
};

/**
 * Adds a theater the way a movie is added: every tab can be filled in first, then one
 * "Create theater" saves it all. The theater starts as a draft.
 */
export function NewTheaterEditor() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [tried, setTried] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const activeTab = tabFrom(NEW_THEATER_TABS, searchParams.get("tab"));
  const locationErrors = locationErrorsOf(draft.location);
  const hasChanges = !sameValue(draft, EMPTY_DRAFT);

  const create = useMutation({
    mutationFn: async (submitted: Draft): Promise<{ theater: Theater; missed: string[] }> => {
      const { location, contacts } = submitted;
      const theater = await theatersApi.create({
        name: location.name.trim(),
        address: location.address.trim(),
        district: location.district.trim(),
        city: location.city.trim(),
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        postalCode: blankToNull(location.postalCode),
        transitInfo: blankToNull(location.transitInfo),
        parkingInfo: blankToNull(location.parkingInfo),
        email: blankToNull(contacts.email),
        whatsapp: blankToNull(contacts.whatsapp.replace(/\s+/g, "")),
        showContactsPublic: contacts.showContactsPublic,
      });
      // The theater exists from here on: what fails next is reported, not thrown, so the
      // admin lands on the new theater to finish it rather than creating it twice.
      const missed: string[] = [];
      const step = async (key: string, write: () => Promise<unknown>) => {
        try {
          await write();
        } catch {
          missed.push(STEP_LABELS[key]);
        }
      };
      await step("hours", () => theatersApi.replaceHours(theater.id, weekInput(submitted.days)));
      if (contacts.phones.length > 0) {
        await step("phones", () => theatersApi.replacePhones(theater.id, phonesInput(contacts.phones)));
      }
      if (submitted.facilities.length > 0) {
        await step("facilities", () =>
          theatersApi.replaceFacilities(theater.id, orderedFacilities(submitted.facilities)),
        );
      }
      if (!pricesBlank(submitted.prices)) {
        await step("prices", () => theatersApi.replacePrices(theater.id, pricesInput(submitted.prices)));
      }
      await step("halls", async () => {
        for (let number = 1; number <= submitted.halls; number += 1) {
          await hallsApi.create(theater.id, `Hall ${number}`);
        }
      });
      return { theater, missed };
    },
    onSuccess: ({ theater, missed }) => {
      void queryClient.invalidateQueries({ queryKey: THEATERS_KEY });
      if (missed.length > 0) {
        showToast({
          title: "Theater created",
          message: `${theater.name} was created as a draft, but its ${missed.join(", ")} weren't saved. Add them on its tabs.`,
          variant: "error",
        });
      } else {
        showToast({
          title: "Theater created",
          message: `${theater.name} was created as a draft. Publish it when it's ready to sell tickets.`,
          variant: "success",
        });
      }
      router.push(`/admin/theaters/${theater.id}`);
    },
    onError: (error) => setSaveError(error.message),
  });

  function update(next: Partial<Draft>) {
    setDraft({ ...draft, ...next });
    setSaveError(null);
    if (create.isError) create.reset();
  }

  function changeTab(tab: TheaterEditorTab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function discard() {
    setDraft(EMPTY_DRAFT);
    setTried(false);
    setSaveError(null);
    create.reset();
  }

  function save() {
    setTried(true);
    const locationError = firstError(locationErrors);
    if (locationError) {
      setSaveError(locationError);
      changeTab("location");
      return;
    }
    if (!pricesBlank(draft.prices) && !pricesValid(draft.prices)) {
      setSaveError("Enter a price above zero for every zone, e.g. 190 or 190.50, or leave all three empty.");
      changeTab("pricing");
      return;
    }
    if (draft.contacts.phones.some((phone) => !phone.label.trim() || phone.number.replace(/\s+/g, "").length < 4)) {
      setSaveError("Give every phone number a label and a number, or remove it.");
      changeTab("contacts");
      return;
    }
    setSaveError(null);
    create.mutate(draft);
  }

  const counts: Partial<Record<TheaterEditorTab, number>> = {
    contacts: draft.contacts.phones.length,
    facilities: draft.facilities.length,
    halls: draft.halls,
  };
  const title = draft.location.name.trim() || "New theater";
  const place = [draft.location.district.trim(), draft.location.city.trim()].filter(Boolean).join(", ");

  return (
    <div className={`mx-auto w-full max-w-[1500px] space-y-4 ${hasChanges ? "pb-24" : ""}`}>
      <TheaterEditorHeader
        title={title}
        meta={
          <>
            <span>Draft · not on the website until it&apos;s published</span>
            {place && <span>{place}</span>}
          </>
        }
        aside={
          <span
            title="A new theater is a draft until it is published."
            className="inline-flex min-h-9 cursor-not-allowed items-center gap-2 border border-white/[0.08] px-3 text-xs text-stone-600"
          >
            <Eye aria-hidden="true" className="size-3.5" />
            View on site
          </span>
        }
      />

      <AdminEditorTabs
        tabs={NEW_THEATER_TABS}
        activeTab={activeTab}
        counts={counts}
        onChange={changeTab}
        label="New theater sections"
        idPrefix="theater-tab"
        panelId="theater-tab-panel"
      />

      <div
        id="theater-tab-panel"
        role="tabpanel"
        aria-labelledby={`theater-tab-${activeTab}`}
        tabIndex={0}
        className="min-w-0 outline-none"
      >
        {activeTab === "location" && (
          <LocationEditor
            form={draft.location}
            onChange={(location) => update({ location })}
            errors={tried ? locationErrors : {}}
          />
        )}
        {activeTab === "hours" && (
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
            <WeeklyHoursEditor days={draft.days} onChange={(days) => update({ days })} />
            <TheaterPanel title="Special dates">
              <p className="text-xs leading-5 text-stone-500">
                Holidays and other one-off hours can be added once the theater is created.
              </p>
            </TheaterPanel>
          </div>
        )}
        {activeTab === "contacts" && (
          <ContactsEditor form={draft.contacts} onChange={(contacts) => update({ contacts })} />
        )}
        {activeTab === "facilities" && (
          <FacilitiesEditor selected={draft.facilities} onChange={(facilities) => update({ facilities })} />
        )}
        {activeTab === "halls" && <HallsDraft halls={draft.halls} onChange={(halls) => update({ halls })} />}
        {activeTab === "pricing" && (
          <PricesEditor
            prices={draft.prices}
            onChange={(prices) => update({ prices })}
            notes={
              <p className="text-amber-200">
                Optional now, but a theater needs prices before it can be published.
              </p>
            }
          />
        )}
      </div>

      {hasChanges && (
        <AdminUnsavedBar
          error={saveError}
          pending={create.isPending}
          saveLabel="Create theater"
          pendingLabel="Creating..."
          onDiscard={discard}
          onSave={save}
        />
      )}
    </div>
  );
}

function HallsDraft({ halls, onChange }: { halls: number; onChange: (halls: number) => void }) {
  const stepButton =
    "flex size-10 items-center justify-center text-stone-200 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <TheaterPanel
        title="Halls"
        aside={
          <span className="text-[11px] text-stone-500">
            {halls * SEATS_PER_NEW_HALL} seats
          </span>
        }
      >
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm text-stone-300">Number of halls</span>
          <div className="flex border border-white/[0.12] bg-[#100e0d]">
            <button
              type="button"
              aria-label="Fewer halls"
              disabled={halls <= 1}
              onClick={() => onChange(halls - 1)}
              className={stepButton}
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <span aria-live="polite" className="flex w-12 items-center justify-center font-mono text-base font-semibold text-stone-100">
              {halls}
            </span>
            <button
              type="button"
              aria-label="More halls"
              disabled={halls >= MAX_NEW_HALLS}
              onClick={() => onChange(halls + 1)}
              className={stepButton}
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: halls }, (_, index) => (
            <span
              key={index}
              className="inline-flex min-h-8 items-center border border-white/[0.12] bg-[#100e0d] px-3 text-xs text-stone-300"
            >
              Hall {index + 1}
            </span>
          ))}
        </div>
      </TheaterPanel>
      <TheaterPanel title="After creating">
        <p className="text-xs leading-5 text-stone-400">
          Each hall starts as 12 rows × 16 seats in 2D. Rename halls, set their format and draw their seat
          layouts on the theater&apos;s Halls tab.
        </p>
      </TheaterPanel>
    </div>
  );
}

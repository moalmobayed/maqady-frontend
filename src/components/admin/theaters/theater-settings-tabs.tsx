"use client";

import { CalendarClock, Check, Plus, X } from "@/components/ui/icons";
import { useState } from "react";
import {
  AdminMovieField,
  AdminMovieToggle,
  adminMovieInputClassName,
} from "@/components/admin/movies/admin-movie-form-controls";
import { theatersApi } from "@/lib/admin/theaters/api";
import type { Facility, Theater } from "@/lib/admin/theaters/types";
import { useTheaterWrite } from "./theater-detail";
import {
  ContactsEditor,
  DEFAULT_DAY,
  FacilitiesEditor,
  LocationEditor,
  PricesEditor,
  TheaterPanel,
  WEEK,
  WeeklyHoursEditor,
  blankToNull,
  firstError,
  locationErrorsOf,
  orderedFacilities,
  phonesInput,
  pricesInput,
  pricesValid,
  sameValue,
  timeInputClassName,
  weekInput,
  type ContactsForm,
  type LocationForm,
  type PricesForm,
  type WeekForm,
} from "./theater-form-sections";
import { UnsavedBar } from "./theater-ui";

// --- Location ------------------------------------------------------------------------------

function locationOf(theater: Theater): LocationForm {
  return {
    name: theater.name,
    address: theater.address,
    district: theater.district,
    city: theater.city,
    postalCode: theater.postalCode ?? "",
    latitude: String(theater.latitude),
    longitude: String(theater.longitude),
    transitInfo: theater.transitInfo ?? "",
    parkingInfo: theater.parkingInfo ?? "",
  };
}

export function LocationTab({ theater }: { theater: Theater }) {
  const initial = locationOf(theater);
  const [form, setForm] = useState(initial);
  const write = useTheaterWrite(theater);
  const errors = locationErrorsOf(form);
  const error = firstError(errors);

  const save = () => {
    if (error) return;
    const changes: Record<string, string | number | null> = {};
    for (const key of ["name", "address", "district", "city"] as const) {
      if (form[key] !== initial[key]) changes[key] = form[key].trim();
    }
    for (const key of ["postalCode", "transitInfo", "parkingInfo"] as const) {
      if (form[key] !== initial[key]) changes[key] = blankToNull(form[key]);
    }
    if (form.latitude !== initial.latitude) changes.latitude = Number(form.latitude);
    if (form.longitude !== initial.longitude) changes.longitude = Number(form.longitude);
    write.mutate(() => theatersApi.update(theater.id, changes));
  };

  return (
    <>
      <LocationEditor
        form={form}
        onChange={setForm}
        errors={errors}
        mapFallback={{ latitude: theater.latitude, longitude: theater.longitude }}
      />
      {!sameValue(form, initial) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          error={error}
          onDiscard={() => setForm(initial)}
          onSave={save}
        />
      )}
    </>
  );
}

// --- Opening hours ---------------------------------------------------------------------------

function hoursOf(theater: Theater): WeekForm {
  const days: WeekForm = {};
  for (const { weekday } of WEEK) {
    const day = theater.hours.find((entry) => entry.weekday === weekday);
    days[weekday] = day
      ? { open: !day.closed, opens: day.opens ?? DEFAULT_DAY.opens, closes: day.closes ?? DEFAULT_DAY.closes }
      : { ...DEFAULT_DAY };
  }
  return days;
}

export function HoursTab({ theater }: { theater: Theater }) {
  const initial = hoursOf(theater);
  const [days, setDays] = useState(initial);
  const write = useTheaterWrite(theater);
  const neverSet = theater.hours.length === 0;

  return (
    <>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
        <WeeklyHoursEditor
          days={days}
          onChange={setDays}
          notice={
            neverSet && (
              <p className="mb-3 text-xs text-amber-200">
                Hours were never set. Customers can&apos;t book until they are saved.
              </p>
            )
          }
        />
        <SpecialDates theater={theater} />
      </div>
      {(neverSet || !sameValue(days, initial)) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          onDiscard={() => setDays(initial)}
          onSave={() => write.mutate(() => theatersApi.replaceHours(theater.id, weekInput(days)))}
        />
      )}
    </>
  );
}

function formatSpecial(date: string, closed: boolean, opens: string | null, closes: string | null): string {
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
  return closed || !opens || !closes ? `${day} · Closed` : `${day} · ${opens} – ${closes}`;
}

const EMPTY_SPECIAL = { cinemaDate: "", label: "", closed: false, opens: "12:00", closes: "02:00" };

function SpecialDates({ theater }: { theater: Theater }) {
  const write = useTheaterWrite(theater);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY_SPECIAL);
  const canAdd = draft.cinemaDate !== "" && draft.label.trim() !== "";

  const add = () =>
    write.mutate(
      async () => {
        await theatersApi.addSpecialDate(theater.id, {
          cinemaDate: draft.cinemaDate,
          label: draft.label.trim(),
          closed: draft.closed,
          ...(draft.closed ? {} : { opens: draft.opens, closes: draft.closes }),
        });
      },
      {
        onSuccess: () => {
          setAdding(false);
          setDraft(EMPTY_SPECIAL);
        },
      },
    );

  return (
    <TheaterPanel title="Special dates">
      <div className="flex flex-col gap-2">
        {theater.specialDates.length === 0 && !adding && (
          <p className="text-sm text-stone-500">No special dates coming up.</p>
        )}
        {theater.specialDates.map((special) => (
          <div key={special.id} className="flex items-center gap-3 border border-white/[0.12] bg-[#100e0d] p-3">
            <CalendarClock aria-hidden="true" className="size-4 text-amber-300" />
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium text-stone-100">{special.label}</span>
              <span className="font-mono text-xs text-stone-500">
                {formatSpecial(special.cinemaDate, special.closed, special.opens, special.closes)}
              </span>
            </span>
            <button
              type="button"
              aria-label={`Remove ${special.label}`}
              disabled={write.isPending}
              onClick={() => write.mutate(() => theatersApi.removeSpecialDate(theater.id, special.id))}
              className="flex size-8 items-center justify-center text-stone-500 hover:text-stone-100"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
        {adding ? (
          <div className="flex flex-col gap-3 border border-white/[0.12] p-3">
            <AdminMovieField label="Name">
              <input
                value={draft.label}
                placeholder="Armed Forces Day"
                onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                className={adminMovieInputClassName}
              />
            </AdminMovieField>
            <AdminMovieField label="Date">
              <input
                type="date"
                value={draft.cinemaDate}
                onChange={(event) => setDraft({ ...draft, cinemaDate: event.target.value })}
                className={`${adminMovieInputClassName} [color-scheme:dark]`}
              />
            </AdminMovieField>
            <AdminMovieToggle
              checked={!draft.closed}
              label={draft.closed ? "Closed all day" : "Open"}
              onChange={(open) => setDraft({ ...draft, closed: !open })}
            />
            {!draft.closed && (
              <span className="flex items-center gap-2">
                <input
                  type="time"
                  aria-label="Opens"
                  value={draft.opens}
                  onChange={(event) => setDraft({ ...draft, opens: event.target.value })}
                  className={timeInputClassName}
                />
                <span className="text-xs text-stone-500">to</span>
                <input
                  type="time"
                  aria-label="Closes"
                  value={draft.closes}
                  onChange={(event) => setDraft({ ...draft, closes: event.target.value })}
                  className={timeInputClassName}
                />
              </span>
            )}
            <span className="flex gap-2">
              <button
                type="button"
                disabled={!canAdd || write.isPending}
                onClick={add}
                className="inline-flex min-h-9 items-center gap-2 bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check aria-hidden="true" className="size-3.5" />
                Add date
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="min-h-9 px-3 text-xs text-stone-400 hover:text-white"
              >
                Cancel
              </button>
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex min-h-10 items-center justify-center gap-2 border border-dashed border-white/[0.2] text-xs font-medium text-stone-300 transition hover:border-white/40 hover:text-white"
          >
            <Plus aria-hidden="true" className="size-3.5" />
            Add special date
          </button>
        )}
      </div>
    </TheaterPanel>
  );
}

// --- Contacts -------------------------------------------------------------------------------

function contactsOf(theater: Theater): ContactsForm {
  return {
    phones: theater.phones.map(({ label, number }) => ({ label, number })),
    email: theater.email ?? "",
    whatsapp: theater.whatsapp ?? "",
    showContactsPublic: theater.showContactsPublic,
  };
}

export function ContactsTab({ theater }: { theater: Theater }) {
  const initial = contactsOf(theater);
  const [form, setForm] = useState(initial);
  const write = useTheaterWrite(theater);

  const save = () =>
    write.mutate(async () => {
      let result: Theater | undefined;
      if (!sameValue(form.phones, initial.phones)) {
        result = await theatersApi.replacePhones(theater.id, phonesInput(form.phones));
      }
      const fields: { email?: string | null; whatsapp?: string | null; showContactsPublic?: boolean } = {};
      if (form.email !== initial.email) fields.email = blankToNull(form.email);
      if (form.whatsapp !== initial.whatsapp) fields.whatsapp = blankToNull(form.whatsapp.replace(/\s+/g, ""));
      if (form.showContactsPublic !== initial.showContactsPublic) fields.showContactsPublic = form.showContactsPublic;
      if (Object.keys(fields).length > 0) result = await theatersApi.update(theater.id, fields);
      return result;
    });

  return (
    <>
      <ContactsEditor form={form} onChange={setForm} />
      {!sameValue(form, initial) && (
        <UnsavedBar name={theater.name} pending={write.isPending} onDiscard={() => setForm(initial)} onSave={save} />
      )}
    </>
  );
}

// --- Facilities -----------------------------------------------------------------------------

export function FacilitiesTab({ theater }: { theater: Theater }) {
  const [selected, setSelected] = useState<Facility[]>(theater.facilities);
  const write = useTheaterWrite(theater);
  const ordered = orderedFacilities(selected);

  return (
    <>
      <FacilitiesEditor selected={selected} onChange={setSelected} />
      {!sameValue(ordered, theater.facilities) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          onDiscard={() => setSelected(theater.facilities)}
          onSave={() => write.mutate(() => theatersApi.replaceFacilities(theater.id, ordered))}
        />
      )}
    </>
  );
}

// --- Pricing --------------------------------------------------------------------------------

function pricesOf(theater: Theater): PricesForm {
  const prices = theater.defaultPrices;
  return {
    front: prices ? String(prices.front.amount / 100) : "",
    middle: prices ? String(prices.middle.amount / 100) : "",
    back: prices ? String(prices.back.amount / 100) : "",
  };
}

const PRICE_ERROR = "Enter a price above zero for every zone, e.g. 190 or 190.50.";

export function PricingTab({ theater }: { theater: Theater }) {
  const initial = pricesOf(theater);
  const [prices, setPrices] = useState(initial);
  const write = useTheaterWrite(theater);
  const valid = pricesValid(prices);

  return (
    <>
      <PricesEditor
        prices={prices}
        onChange={setPrices}
        notes={
          !theater.defaultPrices && (
            <p className="text-amber-200">No prices yet: a draft needs them before it can be published.</p>
          )
        }
      />
      {!sameValue(prices, initial) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          error={valid ? null : PRICE_ERROR}
          onDiscard={() => setPrices(initial)}
          onSave={() => {
            if (valid) write.mutate(() => theatersApi.replacePrices(theater.id, pricesInput(prices)));
          }}
        />
      )}
    </>
  );
}

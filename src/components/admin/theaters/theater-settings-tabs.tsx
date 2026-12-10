"use client";

import { CalendarClock, Check, Copy, MapPin, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { theatersApi, type DayHoursInput } from "@/lib/admin/theaters/api";
import { FACILITIES, type Facility, type Phone, type Theater, type Zone } from "@/lib/admin/theaters/types";
import { useTheaterWrite } from "./theater-detail";
import {
  Card,
  FACILITY_LABELS,
  Field,
  Switch,
  UnsavedBar,
  dashedButton,
  ghostButton,
  inputClass,
} from "./theater-ui";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

// --- Location ------------------------------------------------------------------------------

type LocationForm = {
  name: string;
  address: string;
  district: string;
  city: string;
  postalCode: string;
  latitude: string;
  longitude: string;
  transitInfo: string;
  parkingInfo: string;
};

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

const LOCATION_FIELDS: { key: keyof LocationForm; label: string; wide?: boolean; mono?: boolean }[] = [
  { key: "name", label: "Theater name", wide: true },
  { key: "address", label: "Street address", wide: true },
  { key: "district", label: "District" },
  { key: "city", label: "City" },
  { key: "latitude", label: "Latitude", mono: true },
  { key: "longitude", label: "Longitude", mono: true },
  { key: "postalCode", label: "Postal code", mono: true },
  { key: "transitInfo", label: "Public transport", wide: true },
  { key: "parkingInfo", label: "Parking", wide: true },
];

export function mapEmbedUrl(latitude: number, longitude: number): string {
  const bbox = [longitude - 0.006, latitude - 0.004, longitude + 0.006, latitude + 0.004].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

export function LocationTab({ theater }: { theater: Theater }) {
  const initial = locationOf(theater);
  const [form, setForm] = useState(initial);
  const write = useTheaterWrite(theater);
  const latitude = Number(form.latitude);
  const longitude = Number(form.longitude);
  const errors: Partial<Record<keyof LocationForm, string>> = {
    name: form.name.trim() ? undefined : "Give the theater a name",
    address: form.address.trim() ? undefined : "Add the street address",
    district: form.district.trim() ? undefined : "Add the district",
    city: form.city.trim() ? undefined : "Add the city",
    latitude:
      form.latitude.trim() && Number.isFinite(latitude) && Math.abs(latitude) <= 90
        ? undefined
        : "Use decimal degrees, e.g. 30.0609",
    longitude:
      form.longitude.trim() && Number.isFinite(longitude) && Math.abs(longitude) <= 180
        ? undefined
        : "Use decimal degrees, e.g. 31.2194",
    postalCode: !form.postalCode.trim() || /^\d{5}$/.test(form.postalCode.trim()) ? undefined : "Use 5 digits",
  };
  const valid = Object.values(errors).every((error) => !error);
  const mapAt = valid ? { latitude, longitude } : { latitude: theater.latitude, longitude: theater.longitude };

  const save = () => {
    if (!valid) return;
    const changes: Record<string, string | number | null> = {};
    for (const key of ["name", "address", "district", "city"] as const) {
      if (form[key] !== initial[key]) changes[key] = form[key].trim();
    }
    for (const key of ["postalCode", "transitInfo", "parkingInfo"] as const) {
      if (form[key] !== initial[key]) changes[key] = blankToNull(form[key]);
    }
    if (form.latitude !== initial.latitude) changes.latitude = latitude;
    if (form.longitude !== initial.longitude) changes.longitude = longitude;
    write.mutate(() => theatersApi.update(theater.id, changes));
  };

  return (
    <>
      <div className="flex flex-wrap items-stretch gap-5">
        <Card className="grid flex-[1_1_440px] grid-cols-2 content-start gap-x-4 gap-y-3.5">
          {LOCATION_FIELDS.map(({ key, label, wide, mono }) => (
            <Field
              key={key}
              id={`loc-${key}`}
              label={label}
              error={errors[key]}
              className={wide ? "col-span-2" : ""}
            >
              <input
                id={`loc-${key}`}
                value={form[key]}
                aria-invalid={Boolean(errors[key])}
                inputMode={mono ? "decimal" : undefined}
                onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                className={`${inputClass} ${mono ? "font-mono" : ""}`}
              />
            </Field>
          ))}
        </Card>
        <div className="flex min-h-[420px] flex-[1_1_360px] flex-col border border-white/[0.07] bg-[#151311]">
          <iframe
            src={mapEmbedUrl(mapAt.latitude, mapAt.longitude)}
            title={`Map of ${theater.name}`}
            className="block min-h-[380px] w-full flex-1 border-0"
            loading="lazy"
          />
          <span className="flex items-center gap-2 px-3.5 py-2.5 text-[13px] text-stone-400">
            <MapPin aria-hidden="true" className="size-3.5" />
            The pin follows the latitude and longitude.
          </span>
        </div>
      </div>
      {!same(form, initial) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          onDiscard={() => setForm(initial)}
          onSave={save}
        />
      )}
    </>
  );
}

// --- Opening hours ---------------------------------------------------------------------------

type DayForm = { open: boolean; opens: string; closes: string };
/** Sunday first, as the cinema week is read in Egypt; the API numbers Monday 1 … Sunday 7. */
const WEEK: { weekday: number; label: string }[] = [
  { weekday: 7, label: "Sun" },
  { weekday: 1, label: "Mon" },
  { weekday: 2, label: "Tue" },
  { weekday: 3, label: "Wed" },
  { weekday: 4, label: "Thu" },
  { weekday: 5, label: "Fri" },
  { weekday: 6, label: "Sat" },
];
const DEFAULT_DAY: DayForm = { open: true, opens: "12:00", closes: "01:00" };

function hoursOf(theater: Theater): Record<number, DayForm> {
  const days: Record<number, DayForm> = {};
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
  const set = (weekday: number, patch: Partial<DayForm>) =>
    setDays({ ...days, [weekday]: { ...days[weekday], ...patch } });

  const save = () =>
    write.mutate(() =>
      theatersApi.replaceHours(
        theater.id,
        WEEK.map(({ weekday }): DayHoursInput => {
          const day = days[weekday];
          return day.open
            ? { weekday, closed: false, opens: day.opens, closes: day.closes }
            : { weekday, closed: true };
        }),
      ),
    );

  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <Card
          title="Weekly hours"
          className="flex-[2_1_520px] !gap-2.5"
          aside={
            <button
              type="button"
              className={ghostButton}
              onClick={() => setDays(Object.fromEntries(WEEK.map(({ weekday }) => [weekday, { ...days[7] }])))}
            >
              <Copy aria-hidden="true" className="size-3.5" />
              Copy Sunday to all days
            </button>
          }
        >
          {neverSet && (
            <p className="text-[13px] text-amber-200">
              Hours were never set. Customers can&apos;t book until they are saved.
            </p>
          )}
          {WEEK.map(({ weekday, label }) => {
            const day = days[weekday];
            return (
              <div
                key={weekday}
                className="flex min-h-14 flex-wrap items-center gap-3 border-t border-white/[0.07] py-1.5"
              >
                <span className="w-12 font-bold text-stone-100">{label}</span>
                <Switch checked={day.open} label={`${label} open`} onChange={(open) => set(weekday, { open })} />
                {day.open ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      aria-label={`${label} opens`}
                      value={day.opens}
                      onChange={(event) => set(weekday, { opens: event.target.value })}
                      className="h-10 border border-white/[0.22] bg-[#120f0d] px-2.5 font-mono text-sm text-stone-100 [color-scheme:dark]"
                    />
                    <span className="text-stone-400">to</span>
                    <input
                      type="time"
                      aria-label={`${label} closes`}
                      value={day.closes}
                      onChange={(event) => set(weekday, { closes: event.target.value })}
                      className="h-10 border border-white/[0.22] bg-[#120f0d] px-2.5 font-mono text-sm text-stone-100 [color-scheme:dark]"
                    />
                    {day.closes <= day.opens && (
                      <span className="flex h-6 items-center bg-amber-400/[0.14] px-2 text-xs font-semibold text-amber-200">
                        next day
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-sm text-stone-400">Closed</span>
                )}
              </div>
            );
          })}
        </Card>
        <SpecialDates theater={theater} />
      </div>
      {(neverSet || !same(days, initial)) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          onDiscard={() => setDays(initial)}
          onSave={save}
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

function SpecialDates({ theater }: { theater: Theater }) {
  const write = useTheaterWrite(theater);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ cinemaDate: "", label: "", closed: false, opens: "12:00", closes: "02:00" });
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
          setDraft({ cinemaDate: "", label: "", closed: false, opens: "12:00", closes: "02:00" });
        },
      },
    );

  return (
    <Card title="Special dates" className="flex-[1_1_300px] !gap-3">
      {theater.specialDates.length === 0 && !adding && (
        <p className="text-sm text-stone-400">No special dates coming up.</p>
      )}
      {theater.specialDates.map((special) => (
        <div key={special.id} className="flex items-center gap-3 border border-white/[0.12] p-3">
          <CalendarClock aria-hidden="true" className="size-[18px] text-amber-300" />
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-sm font-semibold text-stone-100">{special.label}</span>
            <span className="font-mono text-xs text-stone-400">
              {formatSpecial(special.cinemaDate, special.closed, special.opens, special.closes)}
            </span>
          </span>
          <button
            type="button"
            aria-label={`Remove ${special.label}`}
            disabled={write.isPending}
            onClick={() => write.mutate(() => theatersApi.removeSpecialDate(theater.id, special.id))}
            className="flex size-8 items-center justify-center text-stone-400 hover:text-stone-100"
          >
            <X aria-hidden="true" className="size-[15px]" />
          </button>
        </div>
      ))}
      {adding ? (
        <div className="flex flex-col gap-3 border border-white/[0.12] p-3">
          <Field id="sd-label" label="Name">
            <input
              id="sd-label"
              value={draft.label}
              placeholder="Armed Forces Day"
              onChange={(event) => setDraft({ ...draft, label: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field id="sd-date" label="Date">
            <input
              id="sd-date"
              type="date"
              value={draft.cinemaDate}
              onChange={(event) => setDraft({ ...draft, cinemaDate: event.target.value })}
              className={`${inputClass} [color-scheme:dark]`}
            />
          </Field>
          <span className="flex items-center gap-2.5 text-sm text-stone-300">
            <Switch
              checked={!draft.closed}
              label="Open on this date"
              onChange={(open) => setDraft({ ...draft, closed: !open })}
            />
            {draft.closed ? "Closed all day" : "Open"}
          </span>
          {!draft.closed && (
            <span className="flex items-center gap-2">
              <input
                type="time"
                aria-label="Opens"
                value={draft.opens}
                onChange={(event) => setDraft({ ...draft, opens: event.target.value })}
                className="h-10 border border-white/[0.22] bg-[#120f0d] px-2.5 font-mono text-sm [color-scheme:dark]"
              />
              <span className="text-stone-400">to</span>
              <input
                type="time"
                aria-label="Closes"
                value={draft.closes}
                onChange={(event) => setDraft({ ...draft, closes: event.target.value })}
                className="h-10 border border-white/[0.22] bg-[#120f0d] px-2.5 font-mono text-sm [color-scheme:dark]"
              />
            </span>
          )}
          <span className="flex gap-2">
            <button type="button" disabled={!canAdd || write.isPending} onClick={add} className={ghostButton}>
              <Check aria-hidden="true" className="size-3.5" />
              Add date
            </button>
            <button type="button" onClick={() => setAdding(false)} className="px-3 text-sm text-stone-400">
              Cancel
            </button>
          </span>
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={dashedButton}>
          <Plus aria-hidden="true" className="size-[15px]" />
          Add special date
        </button>
      )}
    </Card>
  );
}

// --- Contacts -------------------------------------------------------------------------------

type ContactsForm = { phones: Phone[]; email: string; whatsapp: string; showContactsPublic: boolean };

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
  const setPhone = (index: number, patch: Partial<Phone>) =>
    setForm({ ...form, phones: form.phones.map((phone, at) => (at === index ? { ...phone, ...patch } : phone)) });

  const save = () =>
    write.mutate(async () => {
      let result: Theater | undefined;
      if (!same(form.phones, initial.phones)) {
        result = await theatersApi.replacePhones(
          theater.id,
          form.phones.map((phone) => ({ label: phone.label.trim(), number: phone.number.replace(/\s+/g, "") })),
        );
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
      <div className="flex flex-wrap items-start gap-5">
        <Card title="Phone numbers" className="flex-[1_1_480px] !gap-3">
          {form.phones.length === 0 && <p className="text-sm text-stone-400">No phone numbers yet.</p>}
          {form.phones.map((phone, index) => (
            <div key={index} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_40px] items-center gap-2">
              <input
                aria-label="Label"
                value={phone.label}
                onChange={(event) => setPhone(index, { label: event.target.value })}
                className={inputClass}
              />
              <input
                aria-label={`${phone.label || "Phone"} number`}
                value={phone.number}
                placeholder="+20227351190"
                onChange={(event) => setPhone(index, { number: event.target.value })}
                className={`${inputClass} font-mono`}
              />
              <button
                type="button"
                aria-label={`Remove ${phone.label || "phone"}`}
                onClick={() => setForm({ ...form, phones: form.phones.filter((_, at) => at !== index) })}
                className="flex h-[46px] w-10 items-center justify-center border border-white/[0.16] text-stone-400 hover:text-stone-100"
              >
                <Trash2 aria-hidden="true" className="size-[15px]" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                phones: [...form.phones, { label: form.phones.length === 0 ? "Main line" : "Box office", number: "+20" }],
              })
            }
            className={`${dashedButton} self-start`}
          >
            <Plus aria-hidden="true" className="size-[15px]" />
            Add number
          </button>
          <p className="text-xs text-stone-500">The first number is the main line. Use the international format, e.g. +20227351190.</p>
        </Card>
        <Card title="Email & WhatsApp" className="flex-[1_1_360px]">
          <Field id="ct-email" label="Email">
            <input
              id="ct-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field id="ct-whatsapp" label="WhatsApp">
            <input
              id="ct-whatsapp"
              value={form.whatsapp}
              placeholder="+201001234567"
              onChange={(event) => setForm({ ...form, whatsapp: event.target.value })}
              className={`${inputClass} font-mono`}
            />
          </Field>
          <span className="flex items-center gap-2.5 text-sm text-stone-300">
            <Switch
              checked={form.showContactsPublic}
              label="Show contacts on website"
              onChange={(showContactsPublic) => setForm({ ...form, showContactsPublic })}
            />
            Show phone numbers and email on the website
          </span>
        </Card>
      </div>
      {!same(form, initial) && (
        <UnsavedBar name={theater.name} pending={write.isPending} onDiscard={() => setForm(initial)} onSave={save} />
      )}
    </>
  );
}

// --- Facilities -----------------------------------------------------------------------------

export function FacilitiesTab({ theater }: { theater: Theater }) {
  const [selected, setSelected] = useState<Facility[]>(theater.facilities);
  const write = useTheaterWrite(theater);
  const ordered = FACILITIES.filter((facility) => selected.includes(facility));

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-2.5">
        {FACILITIES.map((facility) => {
          const on = selected.includes(facility);
          const { label, icon: Icon } = FACILITY_LABELS[facility];
          return (
            <button
              key={facility}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => setSelected(on ? selected.filter((entry) => entry !== facility) : [...selected, facility])}
              className={`flex h-[60px] items-center gap-3 border px-4 text-left text-sm font-semibold text-stone-100 transition-colors ${
                on ? "border-orange-600/60 bg-orange-600/[0.08]" : "border-white/[0.16]"
              }`}
            >
              <Icon aria-hidden="true" className={`size-5 ${on ? "text-orange-500" : "text-stone-500"}`} />
              <span className="flex-1">{label}</span>
              <span
                className={`flex size-5 items-center justify-center border text-[#0d0b0a] ${
                  on ? "border-orange-600 bg-orange-600" : "border-white/40"
                }`}
              >
                {on && <Check aria-hidden="true" className="size-3.5" />}
              </span>
            </button>
          );
        })}
      </div>
      {!same(ordered, theater.facilities) && (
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

const ZONES: { zone: Zone; label: string }[] = [
  { zone: "front", label: "Front" },
  { zone: "middle", label: "Middle" },
  { zone: "back", label: "Back" },
];

function pricesOf(theater: Theater): Record<Zone, string> {
  const prices = theater.defaultPrices;
  return {
    front: prices ? String(prices.front.amount / 100) : "",
    middle: prices ? String(prices.middle.amount / 100) : "",
    back: prices ? String(prices.back.amount / 100) : "",
  };
}

export function PricingTab({ theater }: { theater: Theater }) {
  const initial = pricesOf(theater);
  const [prices, setPrices] = useState(initial);
  const write = useTheaterWrite(theater);
  const valid = ZONES.every(({ zone }) => /^\d+(\.\d{1,2})?$/.test(prices[zone].trim()) && Number(prices[zone]) > 0);

  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex-[2_1_520px] overflow-x-auto border border-white/[0.07]">
          <div role="table" aria-label="Default prices" className="min-w-[520px]">
            <div
              role="row"
              className="grid grid-cols-[minmax(140px,1fr)_repeat(3,120px)] gap-3 bg-[#151311] px-4 py-3 font-mono text-[11px] font-semibold tracking-[0.06em] text-stone-500"
            >
              <span>SEATS</span>
              {ZONES.map(({ label }) => (
                <span key={label}>{label.toUpperCase()}</span>
              ))}
            </div>
            <div role="row" className="grid grid-cols-[minmax(140px,1fr)_repeat(3,120px)] items-center gap-3 border-t border-white/[0.07] px-4 py-2.5">
              <span className="text-sm font-semibold text-stone-100">Every hall and format</span>
              {ZONES.map(({ zone, label }) => (
                <label
                  key={zone}
                  className="flex h-[42px] items-center gap-1.5 border border-white/20 bg-[#120f0d] px-2.5 text-xs text-stone-500 focus-within:border-orange-500/70"
                >
                  EGP
                  <input
                    aria-label={`${label} seat price`}
                    inputMode="decimal"
                    value={prices[zone]}
                    onChange={(event) => setPrices({ ...prices, [zone]: event.target.value })}
                    className="w-full min-w-0 bg-transparent font-mono text-sm text-stone-100 outline-none"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
        <Card title="How prices work" className="flex-[1_1_300px] text-sm leading-6 text-stone-300">
          <p>Each seat costs its row&apos;s zone price. Set each hall&apos;s zones in its layout on the Halls tab.</p>
          <p>A hall&apos;s format (IMAX, VIP…) is a label on its showtimes; it doesn&apos;t change the price.</p>
          {!valid && (
            <p role="alert" className="text-rose-300">
              Enter a price above zero for every zone, e.g. 190 or 190.50.
            </p>
          )}
          {!theater.defaultPrices && (
            <p className="text-amber-200">No prices yet: a draft needs them before it can be published.</p>
          )}
        </Card>
      </div>
      {!same(prices, initial) && (
        <UnsavedBar
          name={theater.name}
          pending={write.isPending}
          onDiscard={() => setPrices(initial)}
          onSave={() => {
            if (!valid) return;
            write.mutate(() =>
              theatersApi.replacePrices(theater.id, {
                front: Math.round(Number(prices.front) * 100),
                middle: Math.round(Number(prices.middle) * 100),
                back: Math.round(Number(prices.back) * 100),
              }),
            );
          }}
        />
      )}
    </>
  );
}

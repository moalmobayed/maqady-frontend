"use client";

import { Check, Copy, MapPin, Plus, Trash2 } from "@/components/ui/icons";
import type { ReactNode } from "react";
import {
  AdminMovieField,
  AdminMovieSectionHeading,
  AdminMovieToggle,
  adminMovieInputClassName,
} from "@/components/admin/movies/admin-movie-form-controls";
import type { DayHoursInput } from "@/lib/admin/theaters/api";
import { FACILITIES, type Facility, type Phone, type Zone } from "@/lib/admin/theaters/types";
import { FACILITY_LABELS } from "./theater-ui";

// The form sections the new-theater editor and the theater's own tabs share. Each one is a
// plain controlled editor: it shows a value and reports changes; saving is up to the page.

export const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** The movie input, sized for a time instead of filling its row. */
export const timeInputClassName =
  "min-h-10 w-[8.5rem] border border-white/[0.12] bg-[#100e0d] px-3 font-mono text-sm text-stone-100 outline-none transition focus:border-orange-400/70 [color-scheme:dark]";
const outlineButton =
  "inline-flex min-h-9 items-center gap-2 border border-white/[0.14] bg-[#151311] px-3 text-xs font-medium text-stone-200 transition hover:border-white/30 hover:text-white";

/** A titled box, as the movie editor's side panels are drawn. */
export function TheaterPanel({
  title,
  aside,
  className = "",
  children,
}: {
  title?: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`h-fit min-w-0 border border-white/[0.08] bg-[#151311] p-4 sm:p-5 ${className}`}>
      {title && <AdminMovieSectionHeading title={title} aside={aside} />}
      {children}
    </section>
  );
}

// --- Location ------------------------------------------------------------------------------

export type LocationForm = {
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
export type LocationErrors = Partial<Record<keyof LocationForm, string>>;

export const EMPTY_LOCATION: LocationForm = {
  name: "",
  address: "",
  district: "",
  city: "Cairo",
  postalCode: "",
  latitude: "",
  longitude: "",
  transitInfo: "",
  parkingInfo: "",
};

export function locationErrorsOf(form: LocationForm): LocationErrors {
  const coordinate = (value: string, limit: number, example: string) => {
    const number = Number(value);
    return value.trim() && Number.isFinite(number) && Math.abs(number) <= limit
      ? undefined
      : `Use decimal degrees, e.g. ${example}`;
  };
  return {
    name: form.name.trim() ? undefined : "Give the theater a name",
    address: form.address.trim() ? undefined : "Add the street address",
    district: form.district.trim() ? undefined : "Add the district",
    city: form.city.trim() ? undefined : "Add the city",
    latitude: coordinate(form.latitude, 90, "30.0609"),
    longitude: coordinate(form.longitude, 180, "31.2194"),
    postalCode: !form.postalCode.trim() || /^\d{5}$/.test(form.postalCode.trim()) ? undefined : "Use 5 digits",
  };
}

export function firstError(errors: Record<string, string | undefined>): string | undefined {
  return Object.values(errors).find(Boolean);
}

export function mapEmbedUrl(latitude: number, longitude: number): string {
  const bbox = [longitude - 0.006, latitude - 0.004, longitude + 0.006, latitude + 0.004].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;
}

/** Cairo, until the form has a place of its own. */
const DEFAULT_MAP = { latitude: 30.0444, longitude: 31.2357 };

export function LocationEditor({
  form,
  onChange,
  errors,
  mapFallback = DEFAULT_MAP,
}: {
  form: LocationForm;
  onChange: (form: LocationForm) => void;
  /** Shown under each field; pass none to keep the form quiet until a save is tried. */
  errors: LocationErrors;
  mapFallback?: { latitude: number; longitude: number };
}) {
  const field = (key: keyof LocationForm, placeholder: string, mono = false) => (
    <input
      value={form[key]}
      placeholder={placeholder}
      aria-invalid={Boolean(errors[key])}
      inputMode={mono ? "decimal" : undefined}
      onChange={(event) => onChange({ ...form, [key]: event.target.value })}
      className={`${adminMovieInputClassName} ${mono ? "font-mono" : ""} aria-[invalid=true]:border-red-400/70`}
    />
  );
  const latitude = Number(form.latitude);
  const longitude = Number(form.longitude);
  const pinned =
    form.latitude.trim() !== "" &&
    form.longitude.trim() !== "" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
  const mapAt = pinned ? { latitude, longitude } : mapFallback;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <section className="min-w-0">
        <AdminMovieField label="Theater name" error={errors.name}>
          {field("name", "Maqady Heliopolis")}
        </AdminMovieField>
        <div className="mt-4">
          <AdminMovieField label="Street address" error={errors.address}>
            {field("address", "12 El Merghany St, Heliopolis")}
          </AdminMovieField>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <AdminMovieField label="District" error={errors.district}>
            {field("district", "Heliopolis")}
          </AdminMovieField>
          <AdminMovieField label="City" error={errors.city}>
            {field("city", "Cairo")}
          </AdminMovieField>
          <AdminMovieField label="Postal code" error={errors.postalCode}>
            {field("postalCode", "11341", true)}
          </AdminMovieField>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <AdminMovieField label="Latitude" error={errors.latitude}>
            {field("latitude", "30.0911", true)}
          </AdminMovieField>
          <AdminMovieField label="Longitude" error={errors.longitude}>
            {field("longitude", "31.3225", true)}
          </AdminMovieField>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <AdminMovieField label="Public transport">
            {field("transitInfo", "Metro line 3, Heliopolis station")}
          </AdminMovieField>
          <AdminMovieField label="Parking">
            {field("parkingInfo", "Free parking under the mall")}
          </AdminMovieField>
        </div>
      </section>
      <aside className="flex min-h-[360px] flex-col border border-white/[0.08] bg-[#151311]">
        <iframe
          src={mapEmbedUrl(mapAt.latitude, mapAt.longitude)}
          title={form.name.trim() ? `Map of ${form.name.trim()}` : "Map"}
          className="block min-h-[320px] w-full flex-1 border-0"
          loading="lazy"
        />
        <span className="flex items-center gap-2 px-4 py-3 text-xs text-stone-500">
          <MapPin aria-hidden="true" className="size-3.5" />
          {pinned ? "The pin follows the latitude and longitude." : "Add latitude and longitude to place the pin."}
        </span>
      </aside>
    </div>
  );
}

// --- Opening hours ---------------------------------------------------------------------------

export type DayForm = { open: boolean; opens: string; closes: string };
export type WeekForm = Record<number, DayForm>;

/** Sunday first, as the cinema week is read in Egypt; the API numbers Monday 1 … Sunday 7. */
export const WEEK: { weekday: number; label: string }[] = [
  { weekday: 7, label: "Sun" },
  { weekday: 1, label: "Mon" },
  { weekday: 2, label: "Tue" },
  { weekday: 3, label: "Wed" },
  { weekday: 4, label: "Thu" },
  { weekday: 5, label: "Fri" },
  { weekday: 6, label: "Sat" },
];
export const DEFAULT_DAY: DayForm = { open: true, opens: "12:00", closes: "01:00" };

export function defaultWeek(): WeekForm {
  return Object.fromEntries(WEEK.map(({ weekday }) => [weekday, { ...DEFAULT_DAY }]));
}

export function weekInput(days: WeekForm): DayHoursInput[] {
  return WEEK.map(({ weekday }): DayHoursInput => {
    const day = days[weekday];
    return day.open ? { weekday, closed: false, opens: day.opens, closes: day.closes } : { weekday, closed: true };
  });
}

export function WeeklyHoursEditor({
  days,
  onChange,
  notice,
}: {
  days: WeekForm;
  onChange: (days: WeekForm) => void;
  notice?: ReactNode;
}) {
  const set = (weekday: number, patch: Partial<DayForm>) =>
    onChange({ ...days, [weekday]: { ...days[weekday], ...patch } });

  return (
    <TheaterPanel
      title="Weekly hours"
      aside={
        <button
          type="button"
          className={outlineButton}
          onClick={() => onChange(Object.fromEntries(WEEK.map(({ weekday }) => [weekday, { ...days[7] }])))}
        >
          <Copy aria-hidden="true" className="size-3.5" />
          Copy Sunday to all days
        </button>
      }
    >
      {notice}
      {WEEK.map(({ weekday, label }) => {
        const day = days[weekday];
        return (
          <div
            key={weekday}
            className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.07] py-2"
          >
            <span className="w-24">
              <AdminMovieToggle checked={day.open} label={label} onChange={(open) => set(weekday, { open })} />
            </span>
            {day.open ? (
              <span className="flex flex-wrap items-center gap-2">
                <input
                  type="time"
                  aria-label={`${label} opens`}
                  value={day.opens}
                  onChange={(event) => set(weekday, { opens: event.target.value })}
                  className={timeInputClassName}
                />
                <span className="text-xs text-stone-500">to</span>
                <input
                  type="time"
                  aria-label={`${label} closes`}
                  value={day.closes}
                  onChange={(event) => set(weekday, { closes: event.target.value })}
                  className={timeInputClassName}
                />
                {day.closes <= day.opens && (
                  <span className="border border-amber-300/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-200">
                    next day
                  </span>
                )}
              </span>
            ) : (
              <span className="text-sm text-stone-500">Closed</span>
            )}
          </div>
        );
      })}
    </TheaterPanel>
  );
}

// --- Contacts -------------------------------------------------------------------------------

export type ContactsForm = { phones: Phone[]; email: string; whatsapp: string; showContactsPublic: boolean };

export const EMPTY_CONTACTS: ContactsForm = { phones: [], email: "", whatsapp: "", showContactsPublic: true };

export function phonesInput(phones: Phone[]): Phone[] {
  return phones.map((phone) => ({ label: phone.label.trim(), number: phone.number.replace(/\s+/g, "") }));
}

export function ContactsEditor({ form, onChange }: { form: ContactsForm; onChange: (form: ContactsForm) => void }) {
  const setPhone = (index: number, patch: Partial<Phone>) =>
    onChange({ ...form, phones: form.phones.map((phone, at) => (at === index ? { ...phone, ...patch } : phone)) });

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <TheaterPanel title="Phone numbers" aside={<span className="text-[11px] text-stone-500">{form.phones.length} added</span>}>
        <div className="flex flex-col gap-2">
          {form.phones.length === 0 && <p className="text-sm text-stone-500">No phone numbers yet.</p>}
          {form.phones.map((phone, index) => (
            <div key={index} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_40px] items-center gap-2">
              <input
                aria-label="Label"
                value={phone.label}
                onChange={(event) => setPhone(index, { label: event.target.value })}
                className={adminMovieInputClassName}
              />
              <input
                aria-label={`${phone.label || "Phone"} number`}
                value={phone.number}
                placeholder="+20227351190"
                onChange={(event) => setPhone(index, { number: event.target.value })}
                className={`${adminMovieInputClassName} font-mono`}
              />
              <button
                type="button"
                aria-label={`Remove ${phone.label || "phone"}`}
                onClick={() => onChange({ ...form, phones: form.phones.filter((_, at) => at !== index) })}
                className="flex min-h-10 w-10 items-center justify-center border border-white/[0.12] text-stone-500 transition hover:border-white/30 hover:text-white"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...form,
              phones: [...form.phones, { label: form.phones.length === 0 ? "Main line" : "Box office", number: "+20" }],
            })
          }
          className={`${outlineButton} mt-3`}
        >
          <Plus aria-hidden="true" className="size-3.5" />
          Add number
        </button>
        <p className="mt-3 text-xs leading-5 text-stone-500">
          The first number is the main line. Use the international format, e.g. +20227351190.
        </p>
      </TheaterPanel>
      <TheaterPanel title="Email & WhatsApp">
        <div className="flex flex-col gap-4">
          <AdminMovieField label="Email">
            <input
              type="email"
              value={form.email}
              placeholder="heliopolis@maqady.com"
              onChange={(event) => onChange({ ...form, email: event.target.value })}
              className={adminMovieInputClassName}
            />
          </AdminMovieField>
          <AdminMovieField label="WhatsApp">
            <input
              value={form.whatsapp}
              placeholder="+201001234567"
              onChange={(event) => onChange({ ...form, whatsapp: event.target.value })}
              className={`${adminMovieInputClassName} font-mono`}
            />
          </AdminMovieField>
          <AdminMovieToggle
            checked={form.showContactsPublic}
            label="Show contacts on the website"
            description="Phone numbers and email appear on the theater's public page."
            onChange={(showContactsPublic) => onChange({ ...form, showContactsPublic })}
          />
        </div>
      </TheaterPanel>
    </div>
  );
}

// --- Facilities -----------------------------------------------------------------------------

export function orderedFacilities(selected: Facility[]): Facility[] {
  return FACILITIES.filter((facility) => selected.includes(facility));
}

export function FacilitiesEditor({
  selected,
  onChange,
}: {
  selected: Facility[];
  onChange: (selected: Facility[]) => void;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-2">
      {FACILITIES.map((facility) => {
        const on = selected.includes(facility);
        const { label, icon: Icon } = FACILITY_LABELS[facility];
        return (
          <button
            key={facility}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => onChange(on ? selected.filter((entry) => entry !== facility) : [...selected, facility])}
            className={`flex min-h-14 items-center gap-3 border px-4 text-left text-sm font-medium transition ${
              on
                ? "border-orange-400/60 bg-orange-500/10 text-orange-100"
                : "border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30 hover:text-stone-100"
            }`}
          >
            <Icon aria-hidden="true" className={`size-5 ${on ? "text-orange-300" : "text-stone-500"}`} />
            <span className="flex-1">{label}</span>
            <span
              className={`flex size-5 items-center justify-center border ${
                on ? "border-orange-400 bg-orange-500/20 text-orange-200" : "border-white/20"
              }`}
            >
              {on && <Check aria-hidden="true" className="size-3.5" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// --- Pricing --------------------------------------------------------------------------------

export type PricesForm = Record<Zone, string>;
export const EMPTY_PRICES: PricesForm = { front: "", middle: "", back: "" };

export const ZONES: { zone: Zone; label: string }[] = [
  { zone: "front", label: "Front" },
  { zone: "middle", label: "Middle" },
  { zone: "back", label: "Back" },
];

export function pricesValid(prices: PricesForm): boolean {
  return ZONES.every(({ zone }) => /^\d+(\.\d{1,2})?$/.test(prices[zone].trim()) && Number(prices[zone]) > 0);
}

export function pricesBlank(prices: PricesForm): boolean {
  return ZONES.every(({ zone }) => prices[zone].trim() === "");
}

/** Pounds as typed → piastres, as the API takes them. */
export function pricesInput(prices: PricesForm): Record<Zone, number> {
  return {
    front: Math.round(Number(prices.front) * 100),
    middle: Math.round(Number(prices.middle) * 100),
    back: Math.round(Number(prices.back) * 100),
  };
}

export function PricesEditor({
  prices,
  onChange,
  notes,
}: {
  prices: PricesForm;
  onChange: (prices: PricesForm) => void;
  notes?: ReactNode;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
      <TheaterPanel title="Default prices">
        <p className="mb-4 text-xs leading-5 text-stone-500">Every hall and format, per seat.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {ZONES.map(({ zone, label }) => (
            <AdminMovieField key={zone} label={`${label} seats`}>
              <span className="flex min-h-10 items-center gap-2 border border-white/[0.12] bg-[#100e0d] px-3 text-xs text-stone-500 transition focus-within:border-orange-400/70">
                EGP
                <input
                  aria-label={`${label} seat price`}
                  inputMode="decimal"
                  value={prices[zone]}
                  placeholder="190"
                  onChange={(event) => onChange({ ...prices, [zone]: event.target.value })}
                  className="w-full min-w-0 bg-transparent font-mono text-sm text-stone-100 outline-none placeholder:text-stone-600"
                />
              </span>
            </AdminMovieField>
          ))}
        </div>
      </TheaterPanel>
      <TheaterPanel title="How prices work">
        <div className="flex flex-col gap-2 text-xs leading-5 text-stone-400">
          <p>Each seat costs its row&apos;s zone price. Set each hall&apos;s zones in its layout on the Halls tab.</p>
          <p>A hall&apos;s format (IMAX, VIP…) is a label on its showtimes; it doesn&apos;t change the price.</p>
          {notes}
        </div>
      </TheaterPanel>
    </div>
  );
}

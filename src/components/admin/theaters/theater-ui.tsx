"use client";

import {
  Accessibility,
  Baby,
  Building2,
  Car,
  CircleAlert,
  CircleParking,
  Coffee,
  Film,
  Moon,
  UtensilsCrossed,
  type LucideIcon,
} from "@/components/ui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminUnsavedBar } from "@/components/admin/admin-unsaved-bar";
import { formatEgp } from "@/components/admin/overview-formatters";
import type {
  Facility,
  Image,
  HallFormat,
  HallStatus,
  Money,
  TheaterStatus,
  TodayHours,
} from "@/lib/admin/theaters/types";

export const FACILITY_LABELS: Record<Facility, { label: string; icon: LucideIcon }> = {
  wheelchair_access: { label: "Wheelchair access", icon: Accessibility },
  free_parking: { label: "Free parking", icon: CircleParking },
  valet_parking: { label: "Valet parking", icon: Car },
  street_parking: { label: "Street parking", icon: CircleParking },
  cafe_bar: { label: "Café & bar", icon: Coffee },
  food_court: { label: "Food court", icon: UtensilsCrossed },
  kids_room: { label: "Kids room", icon: Baby },
  prayer_room: { label: "Prayer room", icon: Moon },
};

export const FORMAT_LABELS: Record<HallFormat, string> = {
  standard: "2D",
  vip: "VIP recliners",
  imax: "IMAX",
  dolby_atmos: "Dolby Atmos",
  "4dx": "4DX",
  screenx: "ScreenX",
  max: "MAX",
};

export const FormatIcon = Film;

/** Piastres as "EGP 1,234". */
export function egp(money: Money | null | undefined): string {
  return money ? formatEgp(money.amount / 100) : "—";
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function hoursText(today: Pick<TodayHours, "closed" | "opens" | "closes">): string {
  if (today.closed || !today.opens || !today.closes) return "Closed";
  return `${today.opens} – ${today.closes}`;
}

const THEATER_STATUS: Record<TheaterStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-emerald-500/[0.14] text-emerald-300" },
  sales_paused: { label: "Sales paused", className: "bg-amber-400/[0.14] text-amber-200" },
  draft: { label: "Draft", className: "bg-white/[0.08] text-stone-300" },
};

const HALL_STATUS: Record<HallStatus, { label: string; className: string }> = {
  active: { label: "In use", className: "bg-emerald-500/[0.14] text-emerald-300" },
  draft: { label: "Draft", className: "bg-white/[0.08] text-stone-300" },
  retired: { label: "Retired", className: "bg-rose-500/[0.12] text-rose-300" },
};

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex h-[26px] items-center whitespace-nowrap px-2.5 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

/** The URL of the smallest variant at least `minWidth` wide (else the largest); null when there is none. */
export function imageUrl(image: Image | null | undefined, minWidth = 0): string | null {
  const variants = image?.variants?.filter((variant) => typeof variant?.url === "string" && variant.url) ?? [];
  if (variants.length === 0) return null;
  const sorted = [...variants].sort((a, b) => a.width - b.width);
  return (sorted.find((variant) => variant.width >= minWidth) ?? sorted[sorted.length - 1]).url;
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "?";
}

/** A theater's cover as a small 16:10 thumbnail; its initials on a building mark when it has no cover. */
export function TheaterThumb({ name, cover }: { name: string; cover: Image | null }) {
  const src = imageUrl(cover, 128);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- media hosts vary by environment; a 64px thumbnail needs no optimizer
      <img src={src} alt="" loading="lazy" className="h-11 w-16 shrink-0 bg-[#2a2420] object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="relative flex h-11 w-16 shrink-0 items-center justify-center bg-[#2a2420] font-mono text-sm font-bold tracking-[0.06em] text-stone-300"
    >
      <Building2 className="absolute right-1 top-1 size-3 text-stone-500" />
      {initials(name)}
    </span>
  );
}

export function TheaterStatusBadge({ status }: { status: TheaterStatus }) {
  return <Badge {...THEATER_STATUS[status]} />;
}

export function HallStatusBadge({ status }: { status: HallStatus }) {
  return <Badge {...HALL_STATUS[status]} />;
}

/** The page title block of the Theaters & halls pages. */
export function PageTitle({
  eyebrow,
  back,
  title,
  subtitle,
  aside,
}: {
  eyebrow?: string;
  back?: { href: string; label: string };
  title: string;
  subtitle?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2.5">
        {eyebrow && (
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-400">
            {eyebrow}
          </span>
        )}
        {back && (
          <Link
            href={back.href}
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-stone-400 hover:text-stone-100"
          >
            <span aria-hidden="true">←</span>
            {back.label}
          </Link>
        )}
        <h1 className="font-admin-display text-5xl font-bold uppercase leading-[0.85] tracking-wide text-stone-100 sm:text-6xl xl:text-7xl">
          {title}
        </h1>
        {subtitle && <div className="text-sm text-stone-400">{subtitle}</div>}
      </div>
      {aside}
    </div>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: LucideIcon;
  tone?: "positive" | "negative" | "neutral";
}) {
  return (
    <article className="flex min-w-0 flex-col gap-2.5 border border-white/[0.07] bg-[#151311] px-[18px] py-4">
      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-stone-400">
        {Icon && <Icon aria-hidden="true" className="size-[15px] text-orange-400" />}
        {label}
      </span>
      <span className="font-admin-display truncate text-[40px] font-bold leading-none text-stone-100">
        {value}
      </span>
      {detail && (
        <span
          className={`font-mono text-xs ${
            tone === "positive"
              ? "text-emerald-300"
              : tone === "negative"
                ? "text-rose-300"
                : "text-stone-400"
          }`}
        >
          {detail}
        </span>
      )}
    </article>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-[26px] w-[46px] shrink-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-orange-600" : "bg-[#3a322d]"
      }`}
    >
      <span
        className={`absolute top-1 size-[18px] bg-stone-100 transition-[left] ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

export const inputClass =
  "h-[46px] w-full min-w-0 border border-white/[0.22] bg-[#120f0d] px-3 text-sm text-stone-100 outline-none placeholder:text-stone-500 focus:border-orange-500/70 aria-[invalid=true]:border-rose-400";

export function Field({
  id,
  label,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-[7px] ${className}`}>
      <label htmlFor={id} className="text-[13px] font-semibold text-stone-200">
        {label}
      </label>
      {children}
      {error && (
        <span role="alert" className="flex items-center gap-1.5 text-[13px] text-rose-300">
          <CircleAlert aria-hidden="true" className="size-3.5" />
          {error}
        </span>
      )}
    </div>
  );
}

export function Card({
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
    <section
      className={`flex min-w-0 flex-col gap-3.5 border border-white/[0.07] bg-[#151311] p-[18px] ${className}`}
    >
      {(title || aside) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {title && (
            <h2 className="font-admin-display text-[22px] font-bold uppercase leading-none text-stone-100">
              {title}
            </h2>
          )}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 bg-orange-600 px-5 text-[15px] font-bold text-[#0d0b0a] transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-60";
export const ghostButton =
  "inline-flex h-10 items-center justify-center gap-2 border border-white/20 px-3.5 text-[13px] font-semibold text-stone-200 transition hover:border-white/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-50";
export const dashedButton =
  "inline-flex h-10 items-center justify-center gap-2 border border-dashed border-white/30 px-3.5 text-sm font-semibold text-stone-300 transition hover:border-white/50 hover:text-white disabled:opacity-50";
export const iconButton =
  "inline-flex size-10 items-center justify-center border border-white/20 text-stone-100 transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-40";
export const dangerIconButton =
  "inline-flex size-10 items-center justify-center border border-rose-400/40 text-rose-300 transition hover:border-rose-300 disabled:cursor-not-allowed disabled:opacity-40";

/** The bar along the bottom while a tab has unsaved changes; the same bar as the movie editor's. */
export function UnsavedBar({
  name,
  pending,
  error,
  onDiscard,
  onSave,
}: {
  name: string;
  pending: boolean;
  error?: string | null;
  onDiscard: () => void;
  onSave: () => void;
}) {
  return (
    <AdminUnsavedBar
      title={`Unsaved changes to ${name}`}
      error={error}
      pending={pending}
      saveLabel="Save theater"
      onDiscard={onDiscard}
      onSave={onSave}
    />
  );
}

export function LoadingBlock({ rows = 4 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="h-14 animate-pulse bg-white/[0.04]" />
      ))}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border border-rose-400/30 bg-rose-500/[0.06] p-4 text-sm text-rose-200">
      <CircleAlert aria-hidden="true" className="size-4" />
      {message}
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${ghostButton} ml-auto`}>
          Try again
        </button>
      )}
    </div>
  );
}

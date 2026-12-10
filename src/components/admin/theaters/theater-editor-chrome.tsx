"use client";

import {
  Armchair,
  ArrowLeft,
  Banknote,
  Building2,
  Clock,
  Gauge,
  MapPin,
  Phone,
  Sparkles,
} from "@/components/ui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import type { AdminEditorTab } from "@/components/admin/admin-editor-tabs";

export type TheaterEditorTab = "overview" | "location" | "hours" | "contacts" | "facilities" | "halls" | "pricing";

const ALL_TABS: readonly AdminEditorTab<TheaterEditorTab>[] = [
  { id: "overview", label: "Overview", icon: Gauge },
  { id: "location", label: "Details & location", icon: MapPin },
  { id: "hours", label: "Opening hours", icon: Clock },
  { id: "contacts", label: "Contacts", icon: Phone },
  { id: "facilities", label: "Facilities", icon: Sparkles },
  { id: "halls", label: "Halls", icon: Armchair },
  { id: "pricing", label: "Pricing", icon: Banknote },
];

/** A saved theater's tabs. */
export const THEATER_TABS = ALL_TABS;
/** A new theater's tabs: the same, less the overview it has no numbers for yet. */
export const NEW_THEATER_TABS = ALL_TABS.filter((tab) => tab.id !== "overview");

export function tabFrom<T extends string>(tabs: readonly AdminEditorTab<T>[], requested: string | null): T {
  return tabs.find((tab) => tab.id === requested)?.id ?? tabs[0].id;
}

/** The back link and title row of the theater editors, laid out as the movie editor's. */
export function TheaterEditorHeader({
  title,
  meta,
  aside,
}: {
  title: string;
  meta?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <>
      <Link
        href="/admin/theaters"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 transition hover:text-white"
      >
        <ArrowLeft aria-hidden="true" className="size-3.5" />
        Theaters
      </Link>

      <section className="flex flex-col gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
        <span className="flex size-20 shrink-0 items-center justify-center border border-white/10 bg-[#151311] text-orange-300 sm:size-[92px]">
          <Building2 aria-hidden="true" className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-admin-display truncate text-4xl font-semibold uppercase leading-none tracking-wide text-stone-100 sm:text-5xl">
            {title}
          </h1>
          {meta && <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-stone-500">{meta}</div>}
        </div>
        {aside && <div className="flex shrink-0 flex-wrap gap-2">{aside}</div>}
      </section>
    </>
  );
}

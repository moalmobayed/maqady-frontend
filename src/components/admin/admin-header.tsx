"use client";

import { Bell, Menu, Search } from "@/components/ui/icons";
import { useEffect, useState } from "react";

function CairoClock() {
  const [formattedTime, setFormattedTime] = useState("");

  useEffect(() => {
    function updateClock() {
      setFormattedTime(
        new Intl.DateTimeFormat("en-GB", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "numeric",
          hour12: true,
          minute: "2-digit",
          timeZone: "Africa/Cairo",
        }).format(new Date()),
      );
    }

    updateClock();
    const timerId = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(timerId);
  }, []);

  return (
    <div className="hidden items-center gap-2 text-right sm:flex">
      <span className="size-2 rounded-full bg-emerald-400" />
      <div>
        <p className="text-[15px] font-medium text-stone-100">
          {formattedTime || "Cairo local time"}
        </p>
        <p className="text-[13px] uppercase tracking-[0.12em] text-stone-300">
          Africa/Cairo
        </p>
      </div>
    </div>
  );
}

export function AdminHeader({
  onOpenNavigation,
}: {
  onOpenNavigation: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center gap-3 border-b border-white/[0.08] bg-[#100e0d]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onOpenNavigation}
        className="rounded-sm p-2 text-stone-200 hover:bg-white/5 lg:hidden"
        aria-label="Open admin navigation"
      >
        <Menu aria-hidden="true" className="size-5" />
      </button>
      <label className="flex h-9 min-w-0 max-w-[500px] flex-1 items-center gap-2.5 border border-white/[0.1] bg-[#151311] px-3 text-stone-400 focus-within:border-orange-500/60">
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <input
          type="search"
          placeholder="Booking no, movie, customer, staff"
          aria-label="Search admin records"
          className="min-w-0 flex-1 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-400"
        />
        <kbd className="hidden border border-white/[0.08] px-1.5 py-0.5 text-[11px] text-stone-400 md:block">
          /
        </kbd>
      </label>
      <div className="ml-auto flex items-center gap-3 sm:gap-5">
        <CairoClock />
        <details className="relative">
          <summary
            aria-label="Notifications"
            className="relative flex size-9 cursor-pointer list-none items-center justify-center border border-white/[0.1] bg-[#151311] text-stone-200 hover:border-white/20 hover:text-white [&::-webkit-details-marker]:hidden"
          >
            <Bell aria-hidden="true" className="size-4" />
          </summary>
          <div className="absolute right-0 top-11 z-30 w-64 border border-white/10 bg-[#181513] p-4 shadow-xl">
            <p className="text-sm font-medium uppercase tracking-wider">
              Notifications
            </p>
            <p className="mt-2 text-sm leading-5 text-stone-300">
              Notifications are not available yet.
            </p>
          </div>
        </details>
      </div>
    </header>
  );
}

"use client";

import { Moon, Sun } from "@/components/ui/icons";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribeToClient = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeToClient,
    () => true,
    () => false,
  );
  const isDark = mounted ? resolvedTheme !== "light" : true;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark mode"
      disabled={!mounted}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="theme-toggle relative inline-flex h-8 w-16 shrink-0 items-center rounded-full border border-border bg-surface-elevated p-1 text-muted-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-default"
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1 top-1 size-6 rounded-full bg-primary shadow transition-transform duration-700 ease-out motion-reduce:transition-none ${
          isDark ? "translate-x-8" : "translate-x-0"
        }`}
      />
      <Sun
        aria-hidden="true"
        className={`absolute left-[7px] z-10 size-[18px] transition-colors ${
          isDark ? "text-muted-foreground" : "text-primary-foreground"
        }`}
      />
      <Moon
        aria-hidden="true"
        className={`absolute right-[7px] z-10 size-[18px] transition-colors ${
          isDark ? "text-primary-foreground" : "text-muted-foreground"
        }`}
      />
    </button>
  );
}

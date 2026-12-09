"use client";

import {
  CalendarDays,
  Clapperboard,
  FileText,
  Images,
  UserRound,
} from "lucide-react";
import type { AdminMovieEditorTab } from "@/lib/admin/movies/types";

const tabDefinitions: {
  id: AdminMovieEditorTab;
  label: string;
  icon: typeof FileText;
}[] = [
  { id: "details", label: "Details", icon: FileText },
  { id: "media", label: "Media", icon: Images },
  { id: "cast-crew", label: "Cast & crew", icon: UserRound },
  { id: "showtimes", label: "Showtimes", icon: CalendarDays },
  { id: "publishing", label: "Publishing", icon: Clapperboard },
];

export function AdminMovieTabs({
  activeTab,
  counts,
  onChange,
}: {
  activeTab: AdminMovieEditorTab;
  counts: Partial<Record<AdminMovieEditorTab, number>>;
  onChange: (tab: AdminMovieEditorTab) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Movie editor sections"
      className="movie-editor-tabs flex min-w-0 overflow-x-auto border-b border-white/[0.1] bg-[#100e0d]"
    >
      {tabDefinitions.map(({ id, label, icon: Icon }) => {
        const selected = activeTab === id;
        const count = counts[id];
        return (
          <button
            key={id}
            id={`movie-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls="movie-tab-panel"
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
                return;
              }
              event.preventDefault();
              const currentIndex = tabDefinitions.findIndex(
                (tab) => tab.id === id,
              );
              const direction = event.key === "ArrowRight" ? 1 : -1;
              const nextIndex =
                (currentIndex + direction + tabDefinitions.length) %
                tabDefinitions.length;
              const nextTab = tabDefinitions[nextIndex];
              onChange(nextTab.id);
              document
                .getElementById(`movie-tab-${nextTab.id}`)
                ?.focus();
            }}
            className={`relative inline-flex min-h-14 shrink-0 items-center gap-2.5 whitespace-nowrap border-0 bg-transparent px-5 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition-transform ${
              selected
                ? "text-stone-100 after:scale-x-100 after:bg-primary"
                : "text-stone-400 after:scale-x-0 after:bg-primary hover:text-white hover:after:scale-x-100"
            }`}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
            {count !== undefined && (
              <span className="text-xs tabular-nums text-stone-500">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

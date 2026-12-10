"use client";

import type { LucideIcon } from "@/components/ui/icons";

export type AdminEditorTab<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
};

/**
 * The tab row of the admin editors (movies, theaters): arrow keys move between tabs,
 * and each tab can show a count.
 */
export function AdminEditorTabs<T extends string>({
  tabs,
  activeTab,
  counts = {},
  onChange,
  label,
  idPrefix,
  panelId,
}: {
  tabs: readonly AdminEditorTab<T>[];
  activeTab: T;
  counts?: Partial<Record<T, number>>;
  onChange: (tab: T) => void;
  label: string;
  idPrefix: string;
  panelId: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="movie-editor-tabs flex min-w-0 overflow-x-auto border-b border-white/[0.1] bg-[#100e0d]"
    >
      {tabs.map(({ id, label: tabLabel, icon: Icon }) => {
        const selected = activeTab === id;
        const count = counts[id];
        return (
          <button
            key={id}
            id={`${idPrefix}-${id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
                return;
              }
              event.preventDefault();
              const currentIndex = tabs.findIndex((tab) => tab.id === id);
              const direction = event.key === "ArrowRight" ? 1 : -1;
              const nextTab =
                tabs[(currentIndex + direction + tabs.length) % tabs.length];
              onChange(nextTab.id);
              document.getElementById(`${idPrefix}-${nextTab.id}`)?.focus();
            }}
            className={`relative inline-flex min-h-14 shrink-0 items-center gap-2.5 whitespace-nowrap border-0 bg-transparent px-5 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition-transform ${
              selected
                ? "text-stone-100 after:scale-x-100 after:bg-primary"
                : "text-stone-400 after:scale-x-0 after:bg-primary hover:text-white hover:after:scale-x-100"
            }`}
          >
            <Icon aria-hidden="true" className="size-4" />
            {tabLabel}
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

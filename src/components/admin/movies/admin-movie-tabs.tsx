"use client";

import {
  CalendarDays,
  Clapperboard,
  FileText,
  Images,
  UserRound,
} from "@/components/ui/icons";
import type { AdminMovieEditorTab } from "@/lib/admin/movies/types";
import {
  AdminEditorTabs,
  type AdminEditorTab,
} from "../admin-editor-tabs";

const tabDefinitions: readonly AdminEditorTab<AdminMovieEditorTab>[] = [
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
    <AdminEditorTabs
      tabs={tabDefinitions}
      activeTab={activeTab}
      counts={counts}
      onChange={onChange}
      label="Movie editor sections"
      idPrefix="movie-tab"
      panelId="movie-tab-panel"
    />
  );
}

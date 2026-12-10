"use client";

import { useState } from "react";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import type { AdminMovieEditorState, AdminMovieStatus } from "@/lib/admin/movies/types";
import { canTransitionAdminMovieStatus } from "@/lib/admin/movies/queries";
import {
  AdminMovieField,
  AdminMovieSectionHeading,
  AdminMovieToggle,
  adminMovieInputClassName,
} from "../admin-movie-form-controls";

const publicationStatuses: {
  value: AdminMovieStatus;
  title: string;
  description: string;
  dotClassName: string;
}[] = [
  {
    value: "draft",
    title: "Draft",
    description: "Still being prepared. Never shown to customers; staff can finish it, publish it or delete it.",
    dotClassName: "bg-stone-400",
  },
  {
    value: "coming_soon",
    title: "Coming soon",
    description: "Listed with a release date. No ticket sales.",
    dotClassName: "bg-amber-300",
  },
  {
    value: "now_showing",
    title: "Now showing",
    description: "Bookable wherever it has showtimes.",
    dotClassName: "bg-emerald-300",
  },
  {
    value: "archived",
    title: "Archived",
    description: "Its run is over. Hidden from customers, but its showtimes, bookings and revenue stay on record. Can be shown again.",
    dotClassName: "bg-stone-500",
  },
];

export function AdminMoviePublishingTab({
  movie,
  onChange,
}: {
  movie: AdminMovieEditorState;
  onChange: (movie: AdminMovieEditorState) => void;
}) {
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false);

  function updatePublishing(
    updates: Partial<AdminMovieEditorState["publishing"]>,
  ) {
    onChange({
      ...movie,
      publishing: { ...movie.publishing, ...updates },
    });
  }

  function selectStatus(status: AdminMovieStatus) {
    if (status === "archived" && movie.status !== "archived") {
      setConfirmArchiveOpen(true);
      return;
    }
    onChange({ ...movie, status });
  }

  function selectHeroVideo(id: string) {
    onChange({
      ...movie,
      videos: movie.videos.map((video) => ({
        ...video,
        isHero: video.id === id,
      })),
      publishing: { ...movie.publishing, heroVideoId: id },
    });
  }

  return (
    <>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.9fr)]">
      <section>
        <AdminMovieSectionHeading
          title="Publication status"
          aside={
            <span className="text-[10px] text-stone-500">
              Choose how the movie appears to customers
            </span>
          }
        />
        <fieldset>
          <legend className="sr-only">Movie publication status</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {publicationStatuses.map((status) => {
              const selected = movie.status === status.value;
              const canSelect = canTransitionAdminMovieStatus(
                movie.status,
                status.value,
              );
              const statusCardClassName = selected
                ? "border-orange-500/60 bg-orange-500/[0.08]"
                : canSelect
                  ? "cursor-pointer border-white/[0.1] bg-[#151311] hover:border-white/25"
                  : "cursor-not-allowed border-white/[0.1] bg-[#151311] opacity-50";
              return (
                <label
                  key={status.value}
                  className={`min-h-[92px] border p-3 transition ${statusCardClassName} focus-within:outline focus-within:outline-2 focus-within:outline-orange-300`}
                >
                  <input
                    type="radio"
                    name="movie-publishing-status"
                    value={status.value}
                    checked={selected}
                    disabled={!canSelect}
                    onChange={() => selectStatus(status.value)}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-sm font-semibold text-stone-100">
                    <span className={`size-2 rounded-full ${status.dotClassName}`} />
                    {status.title}
                  </span>
                  <span className="mt-1.5 block text-xs leading-5 text-stone-500">
                    {status.description}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <p className="mt-3 text-xs leading-5 text-stone-500">
          Draft is for a movie that was never released. Archived is for one that
          was shown and has finished: it keeps its history, and a Now showing movie
          can only be archived, never put back to draft.
        </p>
      </section>

      <section className="space-y-5 border border-white/[0.08] bg-[#151311] p-4 sm:p-5">
        <AdminMovieToggle
          checked={movie.publishing.featureInHomeCarousel}
          onChange={(checked) =>
            updatePublishing({ featureInHomeCarousel: checked })
          }
          label="Feature in the home trailer carousel"
          description="Include this movie in the featured content on the home page."
        />

        <div className="border-t border-white/[0.07] pt-4">
          <AdminMovieField
            label="Hero trailer"
            hint="Choose which video is used for the featured movie preview."
          >
            <select
              value={movie.publishing.heroVideoId}
              onChange={(event) => selectHeroVideo(event.target.value)}
              disabled={movie.videos.length === 0}
              className={`${adminMovieInputClassName} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <option value="">No trailer selected</option>
              {movie.videos.map((video) => (
                <option key={video.id} value={video.id}>
                  {video.title}
                </option>
              ))}
            </select>
          </AdminMovieField>
        </div>

        <div className="grid gap-3 border-t border-white/[0.07] pt-4 sm:grid-cols-2">
          <AdminMovieField label="Tickets on sale from">
            <input
              type="date"
              value={movie.publishing.ticketsOnSaleFrom}
              onChange={(event) =>
                updatePublishing({ ticketsOnSaleFrom: event.target.value })
              }
              className={adminMovieInputClassName}
            />
          </AdminMovieField>
          <AdminMovieField label="Hide after">
            <input
              type="date"
              value={movie.publishing.hideAfter}
              onChange={(event) =>
                updatePublishing({ hideAfter: event.target.value })
              }
              min={movie.publishing.ticketsOnSaleFrom || undefined}
              className={adminMovieInputClassName}
            />
          </AdminMovieField>
        </div>
        <p className="border-t border-white/[0.07] pt-3 text-[11px] leading-5 text-stone-500">
          These settings are local preview values; they will not change what
          customers see until the admin API is connected.
        </p>
      </section>
      </div>
      <ConfirmationDialog
        open={confirmArchiveOpen}
        onClose={() => setConfirmArchiveOpen(false)}
        onConfirm={() => {
          onChange({ ...movie, status: "archived" });
          setConfirmArchiveOpen(false);
        }}
        title="Archive movie"
        description="This hides the movie from customer listings and keeps its history. Save the movie to apply this status."
        confirmLabel="Archive movie"
        intent="danger"
      />
    </>
  );
}

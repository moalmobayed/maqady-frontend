"use client";

import { Upload } from "lucide-react";
import type { ChangeEvent } from "react";
import type { AdminMovieEditorState } from "@/lib/admin/movies/types";
import { AdminMovieArtwork } from "../admin-movie-shared";
import { AdminMovieSectionHeading } from "../admin-movie-form-controls";

export function AdminMovieBackdropPanel({
  movie,
  onSelect,
}: {
  movie: AdminMovieEditorState;
  onSelect: (fileName: string) => void;
}) {
  function selectBackdrop(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onSelect(file.name);
    event.target.value = "";
  }

  return (
    <section className="border border-white/[0.08] bg-[#151311] p-3">
      <AdminMovieSectionHeading
        title="Backdrop · 16:9"
        aside={
          <span className="text-[10px] text-stone-500">
            Shown behind the title and on the home carousel
          </span>
        }
      />
      <AdminMovieArtwork
        tone="ocean"
        title={`${movie.title || "New movie"} · backdrop preview`}
        className="aspect-video w-full border border-white/10"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 border border-white/[0.12] px-3 text-xs text-stone-300 hover:border-orange-400/50 hover:text-white">
          <Upload aria-hidden="true" className="size-3.5" />
          Replace backdrop
          <input
            type="file"
            accept="image/*"
            onChange={selectBackdrop}
            className="sr-only"
          />
        </label>
        <span className="text-[10px] text-stone-500">
          Pick any gallery photo below to preview it as the backdrop.
        </span>
      </div>
      {movie.backdropFileName && (
        <p className="mt-2 break-all text-[10px] text-orange-200/80">
          Selected locally: {movie.backdropFileName}
        </p>
      )}
    </section>
  );
}

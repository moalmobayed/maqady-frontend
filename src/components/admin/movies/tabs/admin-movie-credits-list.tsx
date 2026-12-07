"use client";

import { moveAdminMovieItem } from "@/lib/admin/movies/queries";
import { replaceAdminMovieCredits } from "@/lib/admin/movies/editor-state";
import type { AdminMovieEditorState } from "@/lib/admin/movies/types";
import { AdminMovieSectionHeading } from "../admin-movie-form-controls";
import { AdminMovieCreditRow } from "./admin-movie-credit-row";

export function AdminMovieCreditsList({
  movie,
  onChange,
}: {
  movie: AdminMovieEditorState;
  onChange: (movie: AdminMovieEditorState) => void;
}) {
  function updateCredits(credits: AdminMovieEditorState["credits"]) {
    onChange(replaceAdminMovieCredits(movie, credits));
  }

  return (
    <section className="min-w-0 border border-white/[0.08] bg-[#151311]">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <AdminMovieSectionHeading
          title="Cast & crew"
          aside={
            <span className="text-[10px] text-stone-500">
              {movie.creditCount} credits
            </span>
          }
        />
        <span className="hidden text-[10px] text-stone-500 sm:block">
          Drag-free ordering · use arrows
        </span>
      </div>
      {movie.credits.length > 0 ? (
        <ol className="divide-y divide-white/[0.055]">
          {movie.credits.map((credit, index) => (
            <AdminMovieCreditRow
              key={credit.id}
              credit={credit}
              index={index}
              count={movie.credits.length}
              onChange={(updatedCredit) =>
                updateCredits(
                  movie.credits.map((item) =>
                    item.id === credit.id ? updatedCredit : item,
                  ),
                )
              }
              onMove={(offset) =>
                updateCredits(
                  moveAdminMovieItem(movie.credits, index, offset),
                )
              }
              onRemove={() =>
                updateCredits(
                  movie.credits.filter((item) => item.id !== credit.id),
                )
              }
            />
          ))}
        </ol>
      ) : (
        <p className="px-5 py-10 text-center text-sm text-stone-500">
          {movie.dataAvailability === "catalog-only" && movie.creditCount > 0
            ? `${movie.creditCount} credits exist, but their records are not displayed in this preview.`
            : "No cast or crew added yet."}
        </p>
      )}
    </section>
  );
}

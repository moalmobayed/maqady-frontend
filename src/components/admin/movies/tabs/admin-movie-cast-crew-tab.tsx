"use client";

import type { AdminMovieEditorState } from "@/lib/admin/movies/types";
import { AdminMovieCreditsList } from "./admin-movie-credits-list";
import { AdminMoviePeoplePanel } from "./admin-movie-people-panel";

export function AdminMovieCastCrewTab({
  movie,
  onChange,
}: {
  movie: AdminMovieEditorState;
  onChange: (movie: AdminMovieEditorState) => void;
}) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,0.8fr)]">
      <AdminMovieCreditsList movie={movie} onChange={onChange} />
      <AdminMoviePeoplePanel movie={movie} onChange={onChange} />
    </div>
  );
}

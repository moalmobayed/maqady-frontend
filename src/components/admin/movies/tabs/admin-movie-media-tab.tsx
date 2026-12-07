"use client";

import type {
  AdminMovieEditorState,
  AdminMoviePhoto,
  AdminMovieVideo,
} from "@/lib/admin/movies/types";
import type { ImageAsset } from "@/lib/home/types";
import { AdminMovieBackdropPanel } from "./admin-movie-backdrop-panel";
import { AdminMoviePhotoGallery } from "./admin-movie-photo-gallery";
import { AdminMoviePosterPanel } from "./admin-movie-poster-panel";
import { AdminMovieVideosSection } from "./admin-movie-videos-section";

export function AdminMovieMediaTab({
  movie,
  knownPhotoIds,
  knownVideoIds,
  onChange,
  onPosterUploaded,
  onPosterDeleted,
  onPhotoUploaded,
  onVideoCreated,
  onVideoUpdated,
}: {
  movie: AdminMovieEditorState;
  knownPhotoIds: string[];
  knownVideoIds: string[];
  onChange: (movie: AdminMovieEditorState) => void;
  onPosterUploaded: (poster: ImageAsset) => void;
  onPosterDeleted: () => void;
  onPhotoUploaded: (photo: AdminMoviePhoto) => void;
  onVideoCreated: (video: AdminMovieVideo) => void;
  onVideoUpdated: (video: AdminMovieVideo) => void;
}) {
  function updateBackdropFileName(fileName: string) {
    onChange({ ...movie, backdropFileName: fileName });
  }

  return (
    <div className="space-y-5">
      {movie.dataAvailability === "catalog-only" && (
        <p className="border border-sky-400/20 bg-sky-500/[0.05] px-3 py-2 text-xs leading-5 text-sky-100/80">
          Poster and photo uploads, plus YouTube video additions, are saved to
          the movie. Persisted poster, photo, and video removal are saved to the movie. Backdrop changes,
          media ordering, hero selection,
          video file uploads, and other media changes remain local previews.
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(160px,0.38fr)_minmax(0,1.62fr)]">
        <AdminMoviePosterPanel
          movie={movie}
          onPosterUploaded={onPosterUploaded}
          onPosterDeleted={onPosterDeleted}
        />
        <AdminMovieBackdropPanel
          movie={movie}
          onSelect={updateBackdropFileName}
        />
      </div>
      <AdminMovieVideosSection
        movie={movie}
        knownVideoIds={knownVideoIds}
        onChange={onChange}
        onVideoCreated={onVideoCreated}
        onVideoUpdated={onVideoUpdated}
      />
      <AdminMoviePhotoGallery
        movie={movie}
        knownPhotoIds={knownPhotoIds}
        onChange={onChange}
        onPhotoUploaded={onPhotoUploaded}
      />
    </div>
  );
}

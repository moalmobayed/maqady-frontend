"use client";

import { useUpdateAdminMovie } from "@/lib/admin/movies/client-queries";
import { useToast } from "@/components/ui/toast-provider";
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
  onPhotosSaved,
  onBackdropSaved,
  onVideosSaved,
  onHeroSaved,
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
  onPhotosSaved: (photos: AdminMoviePhoto[]) => void;
  onBackdropSaved: (photoId: string | null) => void;
  onVideosSaved: (videos: AdminMovieVideo[]) => void;
  onHeroSaved: (videoId: string | null) => void;
  onVideoCreated: (video: AdminMovieVideo) => void;
  onVideoUpdated: (video: AdminMovieVideo) => void;
}) {
  const updateMovie = useUpdateAdminMovie();
  const showToast = useToast();

  /** Saves the backdrop (a photo id, or null to clear it); resolves false when the server refuses. */
  async function setBackdrop(photoId: string | null): Promise<boolean> {
    if (movie.id === null) return false;
    try {
      const saved = await updateMovie.mutateAsync({
        movieId: movie.id,
        payload: { backdropPhotoId: photoId === null ? null : Number(photoId) },
        idempotencyKey: crypto.randomUUID(),
      });
      onBackdropSaved(saved.photos.find((photo) => photo.isBackdrop)?.id ?? null);
      showToast({
        variant: "success",
        title: photoId === null ? "Backdrop removed" : "Backdrop set",
        message: photoId === null ? "The movie has no backdrop now." : "Customers see it behind the title.",
      });
      return true;
    } catch (error) {
      showToast({
        variant: "error",
        title: "Backdrop not saved",
        message: error instanceof Error ? error.message : "Please try again.",
      });
      return false;
    }
  }

  /** Saves the home hero trailer (a video id, or null); resolves false when the server refuses. */
  async function setHero(videoId: string | null): Promise<boolean> {
    if (movie.id === null) return false;
    try {
      const saved = await updateMovie.mutateAsync({
        movieId: movie.id,
        payload: { heroVideoId: videoId === null ? null : Number(videoId) },
        idempotencyKey: crypto.randomUUID(),
      });
      onHeroSaved(saved.videos.find((video) => video.isHero)?.id ?? null);
      showToast({
        variant: "success",
        title: videoId === null ? "Hero trailer cleared" : "Hero trailer set",
        message: videoId === null ? "The home carousel has no trailer for this movie." : "It plays on the home carousel.",
      });
      return true;
    } catch (error) {
      showToast({
        variant: "error",
        title: "Hero trailer not saved",
        message: error instanceof Error ? error.message : "Please try again.",
      });
      return false;
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-[minmax(160px,0.38fr)_minmax(0,1.62fr)]">
        <AdminMoviePosterPanel
          movie={movie}
          onPosterUploaded={onPosterUploaded}
          onPosterDeleted={onPosterDeleted}
        />
        <AdminMovieBackdropPanel
          movie={movie}
          knownPhotoIds={knownPhotoIds}
          saving={updateMovie.isPending}
          onPhotoUploaded={onPhotoUploaded}
          onSetBackdrop={setBackdrop}
        />
      </div>
      <AdminMovieVideosSection
        movie={movie}
        knownVideoIds={knownVideoIds}
        onChange={onChange}
        onVideoCreated={onVideoCreated}
        onVideoUpdated={onVideoUpdated}
        onVideosSaved={onVideosSaved}
        onSetHero={setHero}
      />
      <AdminMoviePhotoGallery
        movie={movie}
        knownPhotoIds={knownPhotoIds}
        onChange={onChange}
        onPhotoUploaded={onPhotoUploaded}
        onPhotosSaved={onPhotosSaved}
        onSetBackdrop={setBackdrop}
        settingBackdrop={updateMovie.isPending}
      />
    </div>
  );
}

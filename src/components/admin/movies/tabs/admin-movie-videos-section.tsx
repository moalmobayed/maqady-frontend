"use client";

import { Plus, Upload } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Modal } from "@/components/ui/modal";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast-provider";
import {
  useCreateAdminMovieVideo,
  useDeleteAdminMovieVideo,
  useUpdateAdminMovieVideo,
} from "@/lib/admin/movies/client-queries";
import { moveAdminMovieItem } from "@/lib/admin/movies/queries";
import {
  isValidAdminMovieVideoUrl,
  replaceAdminMovieVideos,
} from "@/lib/admin/movies/editor-state";
import type {
  AdminMovieEditorState,
  AdminMovieVideo,
  AdminMovieVideoKind,
  AdminMovieVideoUpdatePayload,
} from "@/lib/admin/movies/types";
import {
  AdminMovieField,
  AdminMovieSectionHeading,
  adminMovieInputClassName,
} from "../admin-movie-form-controls";
import { AdminMovieVideoRow } from "./admin-movie-video-row";

const videoKinds: AdminMovieVideoKind[] = [
  "trailer",
  "teaser",
  "clip",
  "featurette",
];
const maxVideoSizeBytes = 2 * 1024 * 1024 * 1024;

function videoKindLabel(kind: AdminMovieVideoKind) {
  return `${kind[0].toUpperCase()}${kind.slice(1)}`;
}

export function AdminMovieVideosSection({
  movie,
  knownVideoIds,
  onChange,
  onVideoCreated,
  onVideoUpdated,
}: {
  movie: AdminMovieEditorState;
  knownVideoIds: string[];
  onChange: (movie: AdminMovieEditorState) => void;
  onVideoCreated: (video: AdminMovieVideo) => void;
  onVideoUpdated: (video: AdminMovieVideo) => void;
}) {
  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const [videoSource, setVideoSource] = useState<"upload" | "youtube">("upload");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [durationSeconds, setDurationSeconds] = useState("");
  const [videoKind, setVideoKind] = useState<AdminMovieVideoKind>("featurette");
  const [videoError, setVideoError] = useState("");
  const [videoToDelete, setVideoToDelete] = useState<AdminMovieVideo | null>(null);
  const [videoToEdit, setVideoToEdit] = useState<AdminMovieVideo | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editKind, setEditKind] = useState<AdminMovieVideoKind>("featurette");
  const [editDuration, setEditDuration] = useState("");
  const createVideoMutation = useCreateAdminMovieVideo();
  const deleteVideoMutation = useDeleteAdminMovieVideo();
  const updateVideoMutation = useUpdateAdminMovieVideo();
  const showToast = useToast();
  const idempotencyRequest = useRef<{
    fingerprint: string;
    key: string;
  } | null>(null);

  function updateVideos(videos: AdminMovieVideo[]) {
    onChange(replaceAdminMovieVideos(movie, videos));
  }

  function openVideoEditor(video: AdminMovieVideo) {
    setVideoToEdit(video);
    setEditTitle(video.title);
    setEditKind(
      videoKinds.includes(video.kind as AdminMovieVideoKind)
        ? (video.kind as AdminMovieVideoKind)
        : "featurette",
    );
    setEditDuration(
      video.durationSeconds ? String(video.durationSeconds) : "",
    );
  }

  async function saveVideoEdits() {
    if (!videoToEdit || updateVideoMutation.isPending) return;
    if (!editTitle.trim()) {
      setVideoError("Enter a title for this video.");
      return;
    }
    if (videoToEdit.fileName) {
      updateVideos(
        movie.videos.map((video) =>
          video.id === videoToEdit.id
            ? {
                ...video,
                title: editTitle.trim(),
                kind: editKind,
              }
            : video,
        ),
      );
      setVideoError("");
      setVideoToEdit(null);
      return;
    }

    if (!movie.id) {
      setVideoError("Create the movie before updating this video.");
      return;
    }

    if (!Number.isSafeInteger(Number(editDuration)) || Number(editDuration) <= 0) {
      setVideoError("Enter the video duration in whole seconds.");
      return;
    }

    const videoId = Number(videoToEdit.id);
    if (!Number.isSafeInteger(videoId) || videoId <= 0) {
      setVideoError("This video has an invalid ID.");
      return;
    }

    const payload: AdminMovieVideoUpdatePayload = {
      title: editTitle.trim(),
      kind: editKind,
      durationSeconds: Number(editDuration),
    };

    try {
      const updatedVideo = await updateVideoMutation.mutateAsync({
        movieId: movie.id,
        slug: movie.publicSlug,
        videoId,
        payload,
      });
      onVideoUpdated(updatedVideo);
      setVideoError("");
      setVideoToEdit(null);
      showToast({
        title: "Video updated",
        message: "The video details were saved.",
        variant: "success",
      });
    } catch (error) {
      setVideoError(
        error instanceof Error
          ? error.message
          : "We couldn't update this video. Please try again.",
      );
    }
  }

  async function removeVideo(video: AdminMovieVideo) {
    if (deleteVideoMutation.isPending) return;

    const persistedVideoId = Number(video.id);
    if (
      movie.id &&
      !video.id.startsWith("local-video-") &&
      Number.isSafeInteger(persistedVideoId) &&
      persistedVideoId > 0
    ) {
      try {
        await deleteVideoMutation.mutateAsync({
          movieId: movie.id,
          videoId: persistedVideoId,
        });
        updateVideos(movie.videos.filter((item) => item.id !== video.id));
        showToast({
          title: "Video deleted",
          message: `${video.title} was removed from the movie.`,
          variant: "success",
        });
      } catch (error) {
        showToast({
          title: "Video removal failed",
          message:
            error instanceof Error
              ? error.message
              : "We couldn't delete this video. Please try again.",
          variant: "error",
        });
      }
      return;
    }

    updateVideos(movie.videos.filter((item) => item.id !== video.id));
  }

  function selectVideoFile(file?: File) {
    if (!file) return;
    if (!/\.(mp4|mov)$/i.test(file.name)) {
      setVideoError("Choose an MP4 or MOV video file.");
      setVideoFile(null);
      return;
    }
    if (file.size > maxVideoSizeBytes) {
      setVideoError("Video files must be 2 GB or smaller.");
      setVideoFile(null);
      return;
    }

    setVideoFile(file);
    setVideoError("");
    if (!videoTitle.trim()) {
      setVideoTitle(file.name.replace(/\.(mp4|mov)$/i, ""));
    }
  }

  function closeAddVideo() {
    setAddVideoOpen(false);
    setVideoFile(null);
    setVideoTitle("");
    setVideoUrl("");
    setDurationSeconds("");
    setVideoError("");
  }

  async function addVideo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!videoTitle.trim()) {
      setVideoError("Enter a title for this video.");
      return;
    }

    if (videoSource === "youtube") {
      if (!isValidAdminMovieVideoUrl(videoUrl)) {
        setVideoError("Enter a valid YouTube or youtu.be URL.");
        return;
      }
      const duration = Number(durationSeconds);
      if (!Number.isSafeInteger(duration) || duration <= 0) {
        setVideoError("Enter the video duration in whole seconds.");
        return;
      }
      if (!movie.id || !movie.publicSlug) {
        setVideoError("Create the movie before saving a YouTube video.");
        return;
      }

      const payload = {
        url: videoUrl.trim(),
        title: videoTitle.trim(),
        kind: videoKind,
        durationSeconds: duration,
      };
      const fingerprint = JSON.stringify({ movieId: movie.id, payload });
      if (idempotencyRequest.current?.fingerprint !== fingerprint) {
        idempotencyRequest.current = {
          fingerprint,
          key: crypto.randomUUID(),
        };
      }

      setVideoError("");
      try {
        const video = await createVideoMutation.mutateAsync({
          movieId: movie.id,
          slug: movie.publicSlug,
          payload,
          idempotencyKey: idempotencyRequest.current.key,
          knownVideoIds,
        });
        onVideoCreated(video);
        idempotencyRequest.current = null;
        closeAddVideo();
      } catch (error) {
        setVideoError(
          error instanceof Error
            ? error.message
            : "We couldn't add this video. Please try again.",
        );
      }
      return;
    }

    if (!videoFile) {
      setVideoError("Choose a video file to continue.");
      return;
    }

    updateVideos([
      ...movie.videos,
      {
        id: `local-video-${Date.now()}`,
        title: videoTitle.trim(),
        kind: videoKind,
        duration: "—",
        youtubeUrl: "",
        fileName: videoFile.name,
        isHero: !movie.videos.some((video) => video.isHero),
      },
    ]);
    closeAddVideo();
  }

  const canAddVideo =
    Boolean(videoTitle.trim()) &&
    (videoSource === "upload"
      ? videoFile !== null
      : Boolean(movie.id && movie.publicSlug) &&
        isValidAdminMovieVideoUrl(videoUrl) &&
        Number.isSafeInteger(Number(durationSeconds)) &&
        Number(durationSeconds) > 0);

  return (
    <section className="border border-white/[0.08] bg-[#151311]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <AdminMovieSectionHeading
          title="Videos"
          aside={
            <span className="text-[10px] font-medium text-stone-500">
              {movie.videoCount}
            </span>
          }
        />
        <button
          type="button"
          onClick={() => setAddVideoOpen(true)}
          className="inline-flex min-h-8 items-center gap-1.5 bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-accent"
        >
          <Plus aria-hidden="true" className="size-3.5" />
          Add video
        </button>
      </div>
      <div className="divide-y divide-white/[0.06]">
        {movie.videos.map((video, index) => (
          <AdminMovieVideoRow
            key={video.id}
            video={video}
            index={index}
            count={movie.videos.length}
            onMove={(offset) =>
              updateVideos(moveAdminMovieItem(movie.videos, index, offset))
            }
            onSetHero={() =>
              updateVideos(
                movie.videos.map((item) => ({
                  ...item,
                  isHero: item.id === video.id,
                })),
              )
            }
            onEdit={() => openVideoEditor(video)}
            onRemove={() => setVideoToDelete(video)}
          />
        ))}
        {movie.videos.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-stone-500">
            No videos added yet.
          </p>
        )}
      </div>

      <Modal
        open={addVideoOpen}
        onClose={closeAddVideo}
        title="Add a video"
        size="lg"
        variant="admin-form"
      >
        <form onSubmit={addVideo}>
          <div
            role="tablist"
            aria-label="Video source"
            className="grid grid-cols-2 border-b border-white/[0.12]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={videoSource === "upload"}
              disabled={createVideoMutation.isPending}
              onClick={() => {
                setVideoSource("upload");
                setVideoError("");
              }}
              className={`inline-flex min-h-14 items-center justify-center gap-2 border-b-[3px] px-3 text-sm font-semibold ${
                videoSource === "upload"
                  ? "border-orange-500 text-stone-100"
                  : "border-transparent text-stone-400 hover:text-white"
              }`}
            >
              <Upload aria-hidden="true" className="size-4" />
              Upload from computer
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={videoSource === "youtube"}
              disabled={createVideoMutation.isPending}
              onClick={() => {
                setVideoSource("youtube");
                setVideoError("");
              }}
              className={`min-h-14 border-b-[3px] px-3 text-sm font-semibold ${
                videoSource === "youtube"
                  ? "border-orange-500 text-stone-100"
                  : "border-transparent text-stone-400 hover:text-white"
              }`}
            >
              YouTube link
            </button>
          </div>

          <div className="space-y-5 p-5 sm:p-7">
            {videoSource === "upload" ? (
              <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  selectVideoFile(event.dataTransfer.files[0]);
                }}
                className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center border border-dashed border-orange-500/60 bg-[#100e0d] px-5 text-center transition hover:bg-white/[0.02] sm:min-h-[250px]"
              >
                <input
                  type="file"
                  accept=".mp4,.mov,video/mp4,video/quicktime"
                  aria-label="Choose an MP4 or MOV video"
                  className="sr-only"
                  onChange={(event) =>
                    selectVideoFile(event.currentTarget.files?.[0])
                  }
                />
                <Upload
                  aria-hidden="true"
                  className="mb-3 size-8 text-stone-300"
                />
                <span className="text-base font-semibold text-stone-100">
                  {videoFile?.name ?? "Drop a video file or click to browse"}
                </span>
                <span className="mt-2 text-sm text-stone-400">
                  MP4 or MOV · up to 2 GB · 1080p or higher
                </span>
              </label>
            ) : (
              <AdminMovieField label="YouTube link">
                <input
                  type="url"
                  value={videoUrl}
                  disabled={createVideoMutation.isPending}
                  onChange={(event) => {
                    setVideoUrl(event.target.value);
                    setVideoError("");
                  }}
                  className={adminMovieInputClassName}
                  placeholder="https://youtu.be/..."
                />
              </AdminMovieField>
            )}

            {videoSource === "youtube" && (
              <>
                {!movie.id && (
                  <p
                    role="status"
                    className="border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-xs text-amber-100/80"
                  >
                    Create the movie before saving a YouTube video.
                  </p>
                )}
                <AdminMovieField label="Duration in seconds">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={durationSeconds}
                    disabled={createVideoMutation.isPending}
                    onChange={(event) => {
                      setDurationSeconds(event.target.value);
                      setVideoError("");
                    }}
                    className={adminMovieInputClassName}
                    placeholder="200"
                  />
                </AdminMovieField>
              </>
            )}

            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <AdminMovieField label="Title shown to customers">
                <input
                  value={videoTitle}
                  disabled={createVideoMutation.isPending}
                  onChange={(event) => {
                    setVideoTitle(event.target.value);
                    setVideoError("");
                  }}
                  className={adminMovieInputClassName}
                  placeholder="Behind the scenes"
                />
              </AdminMovieField>
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-stone-100">
                  Type
                </legend>
                <div className="flex flex-wrap gap-2">
                  {videoKinds.map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      aria-pressed={videoKind === kind}
                      disabled={createVideoMutation.isPending}
                      onClick={() => setVideoKind(kind)}
                      className={`min-h-12 border px-3 text-sm font-semibold transition ${
                        videoKind === kind
                          ? "border-stone-100 bg-stone-100 text-[#17120f]"
                          : "border-white/[0.15] text-stone-300 hover:border-white/35"
                      }`}
                    >
                      {videoKindLabel(kind)}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            {videoError && (
              <p role="alert" className="text-sm text-red-300">
                {videoError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-white/[0.12] p-4 sm:px-7 sm:py-5">
            <button
              type="button"
              onClick={closeAddVideo}
              disabled={createVideoMutation.isPending}
              className="min-h-12 border border-white/[0.2] px-5 text-sm font-semibold text-stone-200 hover:border-white/40 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canAddVideo || createVideoMutation.isPending}
              className="min-h-12 bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-accent disabled:cursor-not-allowed disabled:bg-[#292420] disabled:text-stone-500"
            >
              {createVideoMutation.isPending ? "Saving..." : "Add video"}
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        open={videoToEdit !== null}
        onClose={() => {
          setVideoToEdit(null);
          setVideoError("");
        }}
        title={`Edit ${videoToEdit?.title ?? "video"}`}
        description="Update the video details shown in the movie media section."
        size="lg"
      >
        <div className="space-y-4 p-5">
          <AdminMovieField label="Title shown to customers">
            <input
              value={editTitle}
              onChange={(event) => {
                setEditTitle(event.target.value);
                setVideoError("");
              }}
              className={adminMovieInputClassName}
            />
          </AdminMovieField>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-stone-100">
              Type
            </legend>
            <div className="flex flex-wrap gap-2">
              {videoKinds.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={editKind === kind}
                  onClick={() => setEditKind(kind)}
                  className={`min-h-10 border px-3 text-sm font-semibold ${
                    editKind === kind
                      ? "border-stone-100 bg-stone-100 text-[#17120f]"
                      : "border-white/[0.15] text-stone-300"
                  }`}
                >
                  {videoKindLabel(kind)}
                </button>
              ))}
            </div>
          </fieldset>
          {!videoToEdit?.fileName && (
            <AdminMovieField label="Duration in seconds">
              <input
                type="number"
                min="1"
                step="1"
                value={editDuration}
                onChange={(event) => {
                  setEditDuration(event.target.value);
                  setVideoError("");
                }}
                className={adminMovieInputClassName}
              />
            </AdminMovieField>
          )}
          {videoError && (
            <p role="alert" className="text-sm text-red-300">
              {videoError}
            </p>
          )}
          <p className="text-[10px] leading-5 text-stone-500">
            Video title, type, and duration are saved to the movie. YouTube links cannot be changed here.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setVideoToEdit(null);
                setVideoError("");
              }}
              className="min-h-9 border border-white/[0.15] px-3 text-xs font-semibold text-stone-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void saveVideoEdits()}
              disabled={updateVideoMutation.isPending}
              aria-busy={updateVideoMutation.isPending}
              className="min-h-9 bg-primary px-3 text-xs font-semibold text-primary-foreground"
            >
              {updateVideoMutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </Modal>
      <ConfirmationDialog
        open={videoToDelete !== null}
        onClose={() => setVideoToDelete(null)}
        onConfirm={() => {
          if (!videoToDelete || deleteVideoMutation.isPending) return;
          void removeVideo(videoToDelete).finally(() => setVideoToDelete(null));
        }}
        title={`Delete ${videoToDelete?.title ?? "video"}?`}
        description="This video will be permanently removed from the movie."
        confirmLabel="Delete video"
        cancelLabel="Cancel"
        intent="danger"
        pending={deleteVideoMutation.isPending}
      />
    </section>
  );
}

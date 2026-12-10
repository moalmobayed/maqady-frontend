"use client";

import { ArrowDown, ArrowUp, Check, ExternalLink, Film, Pencil, Trash2 } from "@/components/ui/icons";
import type { AdminMovieVideo } from "@/lib/admin/movies/types";
import { AdminMovieArtwork } from "../admin-movie-shared";

const artworkTones = ["ocean", "teal", "violet", "rose", "amber"] as const;

export function AdminMovieVideoRow({
  video,
  index,
  count,
  onMove,
  onSetHero,
  onEdit,
  onRemove,
}: {
  video: AdminMovieVideo;
  index: number;
  count: number;
  onMove: (offset: -1 | 1) => void;
  onSetHero: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid gap-3 p-3 sm:grid-cols-[24px_92px_minmax(140px,1fr)_auto] sm:items-center sm:px-4">
      <div className="flex flex-row gap-1 sm:flex-col">
        <button
          type="button"
          aria-label={`Move ${video.title} up`}
          disabled={index === 0}
          onClick={() => onMove(-1)}
          className="inline-flex size-6 items-center justify-center text-stone-500 hover:text-white disabled:opacity-30"
        >
          <ArrowUp aria-hidden="true" className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Move ${video.title} down`}
          disabled={index === count - 1}
          onClick={() => onMove(1)}
          className="inline-flex size-6 items-center justify-center text-stone-500 hover:text-white disabled:opacity-30"
        >
          <ArrowDown aria-hidden="true" className="size-3.5" />
        </button>
      </div>
      <a
        href={video.youtubeUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Watch ${video.title} on YouTube (opens in a new tab)`}
        className="relative block"
      >
        <AdminMovieArtwork
          tone={artworkTones[index % artworkTones.length]}
          title=""
          className="aspect-video w-full border border-white/[0.08]"
          decorative
        />
        <span className="absolute bottom-1 right-1 bg-black/80 px-1 text-[9px] text-white">
          {video.duration}
        </span>
      </a>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-stone-100">
          {video.title}
        </p>
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[10px] text-stone-500">
          <Film aria-hidden="true" className="size-3 shrink-0" />
          <span className="shrink-0 capitalize">{video.kind} · YouTube ·</span>
          <a
            href={video.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-0 items-center gap-1 text-stone-400 underline-offset-2 hover:text-orange-300 hover:underline"
          >
            <span className="truncate">{video.youtubeUrl}</span>
            <ExternalLink aria-hidden="true" className="size-3 shrink-0" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <button
          type="button"
          aria-pressed={video.isHero}
          onClick={onSetHero}
          className={`inline-flex min-h-8 items-center gap-1.5 border px-2.5 text-[10px] ${
            video.isHero
              ? "border-orange-400/50 bg-orange-500/[0.08] text-orange-200"
              : "border-white/[0.1] text-stone-400 hover:text-white"
          }`}
        >
          {video.isHero && <Check aria-hidden="true" className="size-3" />}
          {video.isHero ? "Home hero trailer" : "Set as hero"}
        </button>
        <button
          type="button"
          aria-label={`Edit ${video.title}`}
          onClick={onEdit}
          className="inline-flex size-8 items-center justify-center border border-white/[0.1] text-stone-500 hover:border-orange-400/40 hover:text-orange-300"
        >
          <Pencil aria-hidden="true" className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label={`Remove ${video.title}`}
          onClick={onRemove}
          className="inline-flex size-8 items-center justify-center border border-white/[0.1] text-stone-500 hover:border-red-400/40 hover:text-red-300"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

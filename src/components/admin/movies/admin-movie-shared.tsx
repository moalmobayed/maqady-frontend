import type {
  AdminMovieArtworkTone,
  AdminMovieStatus,
} from "@/lib/admin/movies/types";
import type { ImageAsset } from "@/lib/home/types";
import { MediaImage } from "@/components/home/media-image";

const artworkStyles: Record<AdminMovieArtworkTone, string> = {
  ocean: "from-sky-300 via-indigo-950 to-slate-950",
  rose: "from-rose-300 via-rose-950 to-slate-950",
  amber: "from-amber-200 via-orange-950 to-stone-950",
  teal: "from-teal-300 via-cyan-950 to-slate-950",
  violet: "from-violet-300 via-purple-950 to-slate-950",
};

const statusStyles: Record<AdminMovieStatus, string> = {
  now_showing: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  coming_soon: "border-amber-500/25 bg-amber-500/10 text-amber-200",
  draft: "border-white/10 bg-white/[0.05] text-stone-300",
  archived: "border-stone-500/20 bg-stone-500/10 text-stone-400",
};

const statusLabels: Record<AdminMovieStatus, string> = {
  now_showing: "Now showing",
  coming_soon: "Coming soon",
  draft: "Draft",
  archived: "Archived",
};

export function AdminMovieArtwork({
  tone,
  image,
  title,
  className = "",
  decorative = false,
}: {
  tone?: AdminMovieArtworkTone;
  image?: ImageAsset | null;
  title: string;
  className?: string;
  decorative?: boolean;
}) {
  if (image) {
    return (
      <MediaImage
        image={image}
        alt={title}
        preferredVariant="small"
        className={className}
        decorative={decorative}
        fallbackLabel={`${title} artwork unavailable`}
      />
    );
  }

  const artworkTone = tone ?? "ocean";
  return (
    <div
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${title} artwork preview`}
      aria-hidden={decorative || undefined}
      className={`relative isolate flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br ${artworkStyles[artworkTone]} ${className}`}
    >
      <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_78%,rgba(255,255,255,0.36),transparent_34%)]" />
      <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
      <span className="relative max-w-[90%] text-center font-admin-display text-[clamp(0.55rem,1.1vw,1.2rem)] font-semibold uppercase leading-tight tracking-wide text-white drop-shadow-lg">
        {title}
      </span>
    </div>
  );
}

export function AdminMovieStatusBadge({
  status,
  compact = false,
}: {
  status: AdminMovieStatus;
  compact?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusStyles[status]} ${
        compact ? "text-[9px]" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${
          status === "now_showing"
            ? "bg-emerald-400"
            : status === "coming_soon"
              ? "bg-amber-300"
              : status === "draft"
                ? "bg-stone-400"
                : "bg-stone-500"
        }`}
      />
      {statusLabels[status]}
    </span>
  );
}

export function AdminMoviePrototypeNotice() {
  return (
    <p
      role="status"
      className="border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-xs leading-5 text-amber-100/80"
    >
      Movie details and status, bulk archives, movie deletion, poster/photo
      uploads, and YouTube video additions are saved to the service. Changes to
      backdrop, video files, media ordering, hero/backdrop selection, credits,
      showtimes, and other publishing settings remain local previews.
    </p>
  );
}

import { AdminPanel } from "@/components/admin/admin-panel";
import { MediaImage } from "@/components/home/media-image";
import { formatCompactEgp } from "@/components/admin/overview-formatters";
import type { AdminOverviewData } from "@/lib/admin/overview-data";

type TopMovie = AdminOverviewData["topMovies"][number];

export function AdminTopMoviesPanel({
  movies,
}: {
  movies: TopMovie[];
}) {
  const maxRevenue = Math.max(0, ...movies.map((movie) => movie.revenue));

  return (
    <AdminPanel title="Top movies by revenue">
      <ol className="space-y-3">
        {movies.map((movie, index) => (
          <li
            key={movie.id}
            className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3"
          >
            <MediaImage
              image={movie.poster}
              alt={`${movie.title} poster`}
              className="h-10 w-7 shrink-0 border border-white/10"
              preferredVariant="small"
              decorative
            />
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="truncate text-[13px] text-stone-100">
                  {movie.title}
                </span>
                <span className="shrink-0 text-xs text-stone-300">
                  {formatCompactEgp(movie.revenue)}
                </span>
              </div>
              <div className="h-1 bg-white/[0.06]">
                <div
                  className="h-full bg-stone-300/80"
                  style={{
                    width: `${maxRevenue ? (movie.revenue / maxRevenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
            <span className="text-right text-[11px] text-stone-400">
              #{index + 1}
            </span>
          </li>
        ))}
      </ol>
    </AdminPanel>
  );
}

import {
  adminMovieGenreIds,
  adminMovieGenreOptions,
} from "@/lib/admin/movies/queries";
import type { AdminMovieEditorState } from "@/lib/admin/movies/types";
import {
  AdminMovieField,
  AdminMovieSectionHeading,
  adminMovieInputClassName,
  adminMovieTextareaClassName,
} from "../admin-movie-form-controls";

const ageRatings = ["G", "PG", "12+", "16+", "18+"];

export function AdminMovieDetailsTab({
  movie,
  onChange,
}: {
  movie: AdminMovieEditorState;
  onChange: (movie: AdminMovieEditorState) => void;
}) {
  function update<K extends keyof AdminMovieEditorState>(
    key: K,
    value: AdminMovieEditorState[K],
  ) {
    onChange({ ...movie, [key]: value });
  }

  function toggleGenre(genre: string) {
    update(
      "genres",
      movie.genres.includes(genre)
        ? movie.genres.filter((item) => item !== genre)
        : [...movie.genres, genre],
    );
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,0.8fr)]">
      {movie.dataAvailability === "catalog-only" && (
        <p className="border border-sky-400/20 bg-sky-500/[0.05] px-3 py-2 text-xs leading-5 text-sky-100/80 xl:col-span-2">
          Full movie details are loaded from the admin detail endpoint. Edits to
          existing movies remain local previews until an update endpoint is
          available.
        </p>
      )}
      <section className="min-w-0">
        <AdminMovieField label="Title">
          <input
            required
            value={movie.title}
            onChange={(event) => update("title", event.target.value)}
            className={adminMovieInputClassName}
            placeholder="Movie title"
          />
        </AdminMovieField>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <AdminMovieField label="Runtime (minutes)">
            <input
              type="number"
              min="1"
              required
              value={movie.runtimeMinutes}
              onChange={(event) => update("runtimeMinutes", event.target.value)}
              className={adminMovieInputClassName}
              placeholder="175"
            />
          </AdminMovieField>
          <AdminMovieField label="Release date">
            <input
              type="date"
              required
              value={movie.releaseDate}
              onChange={(event) => update("releaseDate", event.target.value)}
              className={adminMovieInputClassName}
            />
          </AdminMovieField>
          <AdminMovieField label="Language">
            <input
              required
              value={movie.language}
              onChange={(event) => update("language", event.target.value)}
              className={adminMovieInputClassName}
              placeholder="Arabic, English subtitles"
            />
          </AdminMovieField>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <AdminMovieField label="Country">
            <input
              required
              value={movie.country}
              onChange={(event) => update("country", event.target.value)}
              className={adminMovieInputClassName}
              placeholder="Egypt"
            />
          </AdminMovieField>
          <AdminMovieField label="Production company">
            <input
              required
              value={movie.productionCompany}
              onChange={(event) =>
                update("productionCompany", event.target.value)
              }
              className={adminMovieInputClassName}
              placeholder="Production company"
            />
          </AdminMovieField>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <AdminMovieField label="Budget label">
            <input
              required
              value={movie.budgetLabel}
              onChange={(event) => update("budgetLabel", event.target.value)}
              className={adminMovieInputClassName}
              placeholder="EGP 48M"
            />
          </AdminMovieField>
          <AdminMovieField label="Filming locations">
            <input
              required
              value={movie.filmingLocations}
              onChange={(event) =>
                update("filmingLocations", event.target.value)
              }
              className={adminMovieInputClassName}
              placeholder="Hurghada, Alexandria"
            />
          </AdminMovieField>
          <AdminMovieField label="Rating (0-10)">
            <input
              type="number"
              min="0"
              max="10"
              step="0.1"
              required
              value={movie.rating}
              onChange={(event) => update("rating", event.target.value)}
              className={adminMovieInputClassName}
              placeholder="8.4"
            />
          </AdminMovieField>
          <AdminMovieField label="Rating source">
            <input
              required
              value={movie.ratingSource}
              onChange={(event) => update("ratingSource", event.target.value)}
              className={adminMovieInputClassName}
              placeholder="elCinema users"
            />
          </AdminMovieField>
        </div>

        <div className="mt-4">
          <AdminMovieField
            label="Synopsis"
            hint={`${movie.synopsis.length} / 600`}
          >
            <textarea
              required
              maxLength={600}
              value={movie.synopsis}
              onChange={(event) => update("synopsis", event.target.value)}
              className={adminMovieTextareaClassName}
              placeholder="Write a short synopsis"
            />
          </AdminMovieField>
        </div>

        <section className="mt-5">
          <AdminMovieSectionHeading
            title="Genres"
            aside={
              <span className="text-[11px] text-stone-500">
                {movie.genres.length} selected
              </span>
            }
          />
          <div className="flex flex-wrap gap-2">
            {adminMovieGenreOptions.map((genre) => {
              const selected = movie.genres.includes(genre);
              const genreUnavailableForCreation =
                movie.dataAvailability === "local-draft" &&
                !movie.publicSlug &&
                adminMovieGenreIds[genre] === undefined;
              return (
                <button
                  key={genre}
                  type="button"
                  aria-pressed={selected}
                  disabled={genreUnavailableForCreation}
                  title={
                    genreUnavailableForCreation
                      ? "This genre's backend ID is not available yet."
                      : undefined
                  }
                  onClick={() => toggleGenre(genre)}
                  className={`min-h-8 border px-3 text-xs transition ${
                    selected
                      ? "border-orange-400/60 bg-orange-500/10 text-orange-100"
                      : "border-white/[0.12] bg-[#100e0d] text-stone-400 hover:border-white/30 hover:text-stone-200"
                  } ${
                    genreUnavailableForCreation
                      ? "cursor-not-allowed opacity-40 hover:border-white/[0.12] hover:text-stone-400"
                      : ""
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
          {movie.dataAvailability === "local-draft" && !movie.publicSlug && (
            <p className="mt-2 text-[11px] leading-5 text-stone-500">
              Crime, History, Horror, and War are unavailable for creation
              until their backend genre IDs are provided.
            </p>
          )}
        </section>
      </section>

      <aside className="h-fit border border-white/[0.08] bg-[#151311] p-4 sm:p-5">
        <AdminMovieSectionHeading title="Classification" />
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-stone-300">
            Age rating
          </legend>
          <div className="grid grid-cols-5 gap-1.5">
            {ageRatings.map((rating) => (
              <label
                key={rating}
                className={`flex min-h-9 cursor-pointer items-center justify-center border text-xs font-semibold transition ${
                  movie.ageRating === rating
                    ? "border-stone-100 bg-stone-100 text-[#17120f]"
                    : "border-white/[0.12] bg-[#100e0d] text-stone-300 hover:border-white/30"
                } focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-orange-300`}
              >
                <input
                  type="radio"
                  name="movie-age-rating"
                  value={rating}
                  required={rating === ageRatings[0]}
                  checked={movie.ageRating === rating}
                  onChange={() => update("ageRating", rating)}
                  className="sr-only"
                />
                {rating}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-3 text-xs leading-5 text-stone-500">
          Shown on the movie page, tickets, and at the cinema entrance.
        </p>
      </aside>
    </div>
  );
}

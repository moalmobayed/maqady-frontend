# Admin Movies

- **Route:** `/admin/movies`
- **Requirements:** [FR-14 — Admin Movies](../spec.md)
- **Scope:** Manage movie records and supported catalog metadata.

## Movies list

- Show status filters for All, Now showing, Coming soon, Draft, and Archived,
  with backend-provided counts.
- Search loaded movie titles, slugs, and genres. Keep the search and selected
  status in URL parameters so refresh and browser navigation restore them.
- Load catalog pages with the backend cursor and show how many results are
  loaded. The current list API does not provide cast names, showtime totals, or
  revenue, so those values must not be fabricated.
- Show title/artwork, genres, release date, status, showtime count, media
  counts, cast count, 30-day revenue, and edit/archive/delete actions.
- Add movie opens a local draft. Saving its supported details creates a server
  record through `POST /api/v1/admin/movies` and uses the returned slug.
  Existing movies open by catalog slug. Archive requires confirmation and
  updates selected records through `PATCH /api/v1/admin/movies`. Permanent
  movie deletion requires explicit confirmation and uses
  `DELETE /api/v1/admin/movies/{movieId}`.

## Movie editor

- Provide the five screenshot sections: Details, Media, Cast & crew,
  Showtimes, and Publishing.
- Details edits title, runtime, release date, language, country, production
  company, budget label, filming locations, rating/source, synopsis, genres,
  and age classification.
- Media supports poster uploads and backdrop previews, video previews, photo
  ordering, video hero selection, photo backdrop selection, persistent photo
  uploads, and persistent YouTube video additions.
- Cast & crew supports adding/removing people, assigning supported roles,
  character names, and ordering credits.
- Showtimes displays the movie's upcoming schedule from the authenticated
  admin showtime list.
- Publishing edits draft/coming-soon/now-showing/archived state, home-carousel
  feature, hero trailer, ticket-sale date, and hide-after date.
- Archive from publishing requires confirmation. Archived records remain
  available for history.

## API integration boundary

- The list reads authenticated pages from `GET /api/v1/admin/movies` through a
  same-origin route, including the response's `nextCursor`, `total`, and
  `statusCounts`.
- The list endpoint includes catalog fields and media/credit counts. The
  authenticated `GET /api/v1/admin/movies/{id}` detail endpoint supplies the
  movie metadata used by the editor.
- New drafts are created through `POST /api/v1/admin/movies`. Existing movie
  details and status are updated through `PATCH /api/v1/admin/movies/{id}`.
  Update bodies contain only changed fields; details use the fields defined by
  `UpdateMovieRequest`, and status uses `draft`, `coming_soon`, `now_showing`,
  or `archived`, subject to backend transitions: draft → coming_soon,
  now_showing, or archived; coming_soon → draft, now_showing, or archived;
  now_showing → archived; archived → coming_soon or now_showing. A forbidden
  transition returns `409 CONFLICT`; publishing without a synopsis, runtime,
  release date, and genre returns `409 MOVIE_NOT_PUBLISHABLE`. The backend
  accepts an optional `Idempotency-Key`; the editor sends one. Carousel
  settings, credits, and unsupported media options remain local previews.
  The movie editor's Showtimes tab reads scheduled showtimes for theater 1
  over the next three cinema dates; creation is handled through the admin
  showtime scheduler.
- Bulk archive uses `PATCH /api/v1/admin/movies` with exactly `movieIds` and
  `status: "archived"`. The endpoint is transactional; missing IDs fail the
  entire operation, while `alreadyArchivedIds` are treated as successful
  already-archived records.
- Permanent deletion uses `DELETE /api/v1/admin/movies/{movieId}` after a
  confirmation dialog. There is no bulk-delete operation.
- Photo uploads for persisted movies use one authenticated multipart request
  per file with a UUID `Idempotency-Key`; include only `kind`, optional
  `caption`, and binary `file` fields. Accept JPG/PNG up to 10 MB and 40
  megapixels. Persisted photo removal uses
  `DELETE /api/v1/admin/movies/{movieId}/photos/{photoId}`. Photo
  updates use `PATCH /api/v1/admin/movies/{movieId}/photos/{photoId}` for
  `kind`, `caption`, `position`, and `isBackdrop`. Ordering/backdrop selection,
  backdrop files,
  video file uploads, credits, and publishing changes remain local
  previews. UI feedback must distinguish persisted photo uploads from local
  preview changes.
- YouTube video additions for persisted movies send `url`, `title`, `kind`,
  and `durationSeconds` with a UUID `Idempotency-Key` to
  `POST /api/v1/admin/movies/{id}/videos`. Video file uploads, ordering, and
  hero selection remain local previews. Persisted video removal uses
  `DELETE /api/v1/admin/movies/{movieId}/videos/{videoId}`.
  Persisted video edits use
  `PATCH /api/v1/admin/movies/{movieId}/videos/{videoId}` with `title`,
  `kind`, and `durationSeconds`. The video URL is not editable.
- Poster uploads for persisted movies use `PUT /api/v1/admin/movies/{id}/poster`
  with multipart field `file` only. Accept one JPG/PNG file up to 10 MB, at
  least 400 × 600 pixels, with a 2:3 aspect ratio within 2%. An
  `Idempotency-Key` UUID is optional. Persisted poster removal uses
  `DELETE /api/v1/admin/movies/{id}/poster` and requires confirmation.
  Backdrop uploads remain local previews.
- Implement the remaining read/write contracts and replace local preview
  mutations before treating FR-14 or checklist item T30 as complete.

## Accessibility and responsive behavior

- Use labelled form controls, keyboard-operable tabs and ordering controls,
  visible focus, and clear confirmation before archiving.
- Keep the movies table horizontally scrollable on narrow screens and reflow
  the editor panels without page-level horizontal overflow.

# Admin Showtimes

- **Route:** `/admin/showtimes`
- **Requirements:** [FR-16 — Admin Showtimes](../spec.md)
- **Scope:** Manage showtimes while preventing hall scheduling conflicts.

## Implementation status

The schedule route now loads the live admin showtime list for theater 1 and
supports the API-provided date tabs, timeline/list views, and cursor pagination.
Creation is connected through the same-origin admin route. The form submits
`movieId`, `hallId`, `dates`, `startTime`, zone prices, and `skipUnavailable`;
the API response reports created and skipped dates. Availability is checked
through `POST /api/admin/showtime-checks` whenever the movie, hall, dates, or
start time changes. The form displays authoritative availability, conflicts,
and supported suggested start times before creation. Movie and hall choices
remain mapped from the provided backend identifiers until choice-list
endpoints are connected. Update/archive contracts remain unprovided.

Showtime details are loaded through `GET /api/admin/showtimes/[showtimeId]`
and display live movie, theater, hall, booking count, revenue, occupancy,
status, movability, cancellability, and poster metadata.
The detail drawer can PATCH zone prices with EGP amounts in minor units.
It also loads `GET /api/admin/showtimes/[showtimeId]/cancellation-preview`
to show cancellability, booking/seat impact, refund and counter amounts,
live holds, and notification counts. This preview does not cancel a showtime.
Price updates require an `Idempotency-Key` UUID, reused for retries of the
same price-save action and regenerated when its payload changes. Showtime
creation also requires an `Idempotency-Key`, reused for retries of the same
create request and regenerated when its payload changes.

The backend list endpoint is `GET /api/v1/admin/showtimes`; it returns
theater/date/window metadata, halls, `items`, `nextCursor`, and `total`.
The backend availability endpoint is `POST /api/v1/admin/showtime-checks`;
it returns a per-date result, conflict list, and suggested times.

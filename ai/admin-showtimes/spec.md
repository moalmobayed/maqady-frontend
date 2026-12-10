# Admin Showtimes

- **Route:** `/admin/showtimes`
- **Requirements:** [FR-16 — Admin Showtimes](../spec.md)
- **Scope:** Manage showtimes while preventing hall scheduling conflicts.

## Implementation status

The current route is a UI preview based on the supplied reference screens.
Its schedule, movie/theater/hall choices, and availability conflicts are
sample data; the create flow only previews a proposal and does not save it.

The backend GET endpoint is `GET /api/v1/admin/showtimes`. The known query
parameters are `cursor`, `limit`, required `theaterId` and `date`, and optional
`hallId` and `status`. Its response includes theater/date/window metadata,
halls, `items`, `nextCursor`, and `total`. The provided response has no
showtime items, so the populated item shape is not yet confirmed for row
mapping. Create, update, archive, and authoritative hall-conflict validation
contracts also remain unprovided. Keep T33 open until the schedule is
API-backed and those operations are connected and verified.

In the preview, selecting a movie name in the timeline or list opens a
showtime-details drawer. The displayed occupancy is sample data; booking and
revenue details remain unavailable until the API is connected.

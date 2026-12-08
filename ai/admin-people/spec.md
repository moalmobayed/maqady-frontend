# Admin People

- **Route:** `/admin/people`
- **Requirements:** [FR-15 — Admin People](../spec.md)
- **Scope:** Manage supported people and their movie-credit roles.

## Initial implementation boundary

The staff-authenticated `GET /admin/people` endpoint returns paginated
directory entries with name, roles, optional photo, birth year/place,
credit count, and known-for titles. The `/admin/people` directory uses
these fields for search, role filtering, and filmography previews.
Name searches traverse the cursor-paginated directory so people beyond the
currently loaded cards can be found.
The staff-authenticated `GET /admin/people/{id}` endpoint provides full
profile fields and credits for the person editor. Admin person pages use the
API-provided slug in their URL while resolving it to the numeric ID required
by the detail and update endpoints.
The directory loads 20 entries at a time; role totals are calculated by
scanning the paginated directory before rendering the filters.
Person creation uses the staff-authenticated `POST /admin/people`
endpoint. Editing uses the staff-authenticated
`PATCH /admin/people/{id}` endpoint with an idempotency key. Photo uploads
use `PUT /admin/people/{id}/photo` with an idempotency key and a single
multipart `file` field. Removing a saved portrait uses the staff-authenticated
`DELETE /admin/people/{id}/photo` endpoint after explicit confirmation.
Person deletion uses the staff-authenticated `DELETE /admin/people/{id}`
endpoint after explicit confirmation. Credit management remains unavailable
until its write API contract is available.

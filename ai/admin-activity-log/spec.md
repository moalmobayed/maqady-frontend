# Admin Activity Log

- **Route:** `/admin/activity-log`
- **Requirements:** [FR-20 — Admin Activity Log](../spec.md#fr-20----admin-activity-log-adminactivity-log)
- **Scope:** Staff-only activity history with cursor-based pagination.

The canonical behavior and API requirements are defined in FR-20. The page
uses the authenticated same-origin `/api/admin/activity` route and the
existing admin dashboard shell.

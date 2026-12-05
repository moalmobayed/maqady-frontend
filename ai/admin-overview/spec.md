# Admin Overview

- **Route:** `/admin`
- **Requirements:** [FR-12 — Admin Overview](../spec.md)
- **Scope:** Staff-only dashboard shell and initial overview layout.

## Session access

- Staff sign in through the shared `POST /auth/sessions` endpoint. The
  `kind` discriminator routes staff to `/admin` and customers to `/`.
- Staff sessions may use `/admin`, `/admin/*`, customer-facing pages, and
  customer APIs. A staff visit to `/login` redirects to `/admin`. The
  same-origin sign-out route remains available so staff can end the session.
- Admin pages require an access-token cookie and a `staff` account-kind
  cookie. Customers are redirected to `/`; signed-out visitors are sent to
  `/login`, while guests and staff may access customer-facing pages.
- Sign out uses the same-origin logout route, which revokes the backend
  session and clears the local session cookies.

## Overview

- The dashboard shell provides grouped navigation, a global search field,
  Cairo-local clock, notifications, and account/sign-out controls.
- The overview includes timeframe and theater filters, KPI cards, revenue
  trends, a revenue-by-theater table, payment breakdowns, formats, top movies, occupancy
  heatmap, tonight's showtimes, and operational alerts.
- The revenue-by-theater table shows revenue, tickets, occupancy, average
  ticket, online versus at-cinema share, and change versus the previous period.
  Selecting a theater filters the complete overview to that cinema.
- Overview data is loaded from `GET /api/v1/admin/overview` through the
  same-origin `/api/admin/overview` route. The route requires exactly one
  `period` (`today`, `7d`, or `30d`) and accepts an optional positive integer
  `theaterId`; omit `theaterId` for all cinemas. Do not send `dateFrom` or
  `dateTo` with a period.
- Filter changes reload the complete overview for the selected period and
  cinema. The dashboard presents loading, retryable error, and stale-data
  refresh states; the backend remains responsible for authorization.
- While the overview query is pending, show an accessible skeleton that
  follows the dashboard layout instead of a text-only loading message.
- Currency amounts from the API are minor units and are converted to EGP for
  display. Occupancy and share values are ratios in the API and percentages in
  the dashboard. Null heatmap occupancy represents no data and must remain
  visually distinct from zero occupancy.
- A theater with no ticket sales can return `averageTicket: null`; preserve
  that unavailable value rather than rejecting the overview or treating it as
  zero.
- API change values are relative-change ratios and must be formatted as
  percentages in the UI.

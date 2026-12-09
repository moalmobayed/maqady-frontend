# Admin Payments

- **Route:** `/admin/payments`
- **Requirements:** [FR-18 — Admin Payments](../spec.md)
- **Scope:** Authorized payment-status and transaction operations supported
  by the backend.

The transaction list loads from authenticated `GET /api/v1/admin/payments` via
the same-origin `/api/admin/payments` route. It validates `items`,
`nextCursor`, and `total`, follows the cursor for additional pages, and treats
amounts as integer minor units. Method/status filters and summary counts apply
only to records loaded in the page.

Summary KPIs and reconciliation data load from authenticated
`GET /api/v1/admin/payments/summary` via `/api/admin/payments/summary`. The
page uses the returned date period, server totals, theater reconciliation
rows, and provider consistency fields rather than deriving global totals from
the loaded transaction pages.

CSV export uses authenticated `GET /api/v1/admin/exports/payments.csv` via
`/api/admin/exports/payments.csv`; the provided endpoint has no documented
query parameters, so the page sends none.

The provided responses do not define refund/payout mutation contracts. Do not
infer or fabricate those operations; keep them unavailable until their API
contracts are provided.

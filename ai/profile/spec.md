# User Profile

- **Route:** `/profile`
- **Requirements:** [FR-11 — User Profile](../spec.md)
- **Scope:** Display the authenticated customer's account details.

## Confirmed data contract

- Read the current customer from `GET /me` on the configured Maqady API,
  using the server-held access token as a bearer token.
- The response contains the customer ID, full name, email, phone,
  verification state, and member-since timestamp.
- Update the full name with `PATCH /me`; use the returned customer record as
  the updated profile. Phone is not shown or edited on the profile page.
- Change the password with `PUT /me/password`, sending the current and new
  passwords. Keep both values server-side after submission and clear them on
  success.
- Do not substitute sample values when the service is unavailable or the
  response is invalid. If the session is missing or expired, offer sign-in
  and preserve `/profile` as the safe return destination.

## Unavailable actions

- Saved payment methods are not connected because their API contract is not
  available.
- Sign out sends the access token as a bearer token to
  `DELETE /auth/sessions/current`, then clears the local auth cookies even if
  backend revocation fails.
- Show profile fields read-only and clearly identify unavailable features.
- Do not render example card numbers or store card details.

## Acceptance criteria

- [ ] When the session cookie is present, the header shows a Profile link to
      `/profile`.
- [ ] Sidebar links are stacked vertically on desktop with single-line labels
      and status badges.
- [ ] An authenticated customer sees only profile fields returned by `GET /me`.
- [ ] Full name can be updated; the returned customer response is reflected
      in the profile.
- [ ] Password changes require the current password and a valid new password;
      success clears both password fields and failures explain the issue.
- [ ] Sign out clears both auth cookies and redirects home with a confirmation
      toast.
- [ ] Missing/expired sessions show a sign-in action that returns to `/profile`.
- [ ] API failures and invalid data show an error state, not fabricated profile
      data.
- [ ] Payment-card actions are not presented as functional.

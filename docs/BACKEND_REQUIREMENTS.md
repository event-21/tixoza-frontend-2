# TixOza: Backend Requirements

For the backend developer. This lists what the frontend needs changed on the API, most urgent first.

**Status of the frontend:** every route in the OpenAPI export is wired, apart from the exclusions in section 10. Where an API is missing, the button is disabled and marked "Waiting for a backend API", and no fake data is shown. Admin screens were tested against stubs built from `/api/schema/`, not with a real admin account.

**How this was checked:** unauthenticated GET and OPTIONS requests to `https://tixoza.com/api/`, the schema at `/api/schema/`, and the Apifox export. No login and no writes were made against production, so anything that needs a login is marked "please confirm".

## Summary

| Priority | Area | Items |
|---|---|---|
| P0, before launch | Security | S1 to S9 |
| P0, before launch | Payment flow | P1 to P6 |
| P1 | Schema documentation | Section 3 |
| P1 | Screens blocked on a missing API | Section 4 |
| P2 | Performance and list data | Section 5 |
| P2 | Nice to have | Section 6 |

---

## 1. Security (P0)

| # | Finding | Evidence | What to do |
|---|---|---|---|
| S1 | User profile route is public | `GET /api/accounts/users/{id}/` has no auth in the schema and answers without a token (the export marks it as Bearer). `UserPublic` includes `email` and `role`. | Require auth, and remove `email` from the public serializer. The frontend doesn't use this route. |
| S2 | The Apifox export contains passwords and personal emails | Sample bodies include a shared admin-style password, real-looking Gmail addresses and a Razorpay account id. | If those accounts are real, change their passwords. Scrub the export before sharing it further. |
| S3 | JWTs live in browser storage | The login API returns tokens in the body, so the frontend has to keep them in localStorage or sessionStorage, where any XSS can read them. | Move refresh tokens to an `HttpOnly; Secure; SameSite=Lax` cookie, keep access tokens short-lived, and add CSRF protection on the cookie route. The frontend will need a small change. |
| S4 | No HSTS on the API | The API response has no `Strict-Transport-Security` header. The frontend now sends its own. | Add HSTS in nginx. |
| S5 | CORS allows every origin | `Access-Control-Allow-Origin: *` on all routes, including `admins/*`. | Allow only production, staging and localhost origins. |
| S6 | Schema and docs are public | `/api/schema/` returns the full API without login, including admin routes. `/api/docs/` and `/api/redoc/` exist. | Require staff login, or turn them off in production. Keep access for the frontend team during development. |
| S7 | Django admin is on the public domain | `/admin/` redirects to a public login page. | Restrict it by IP or VPN, and require 2FA for staff. |
| S8 | Webhook redirect | The export says the payment webhook replies with a **302** to `return_url`, and `return_url` comes from the client. | A webhook should answer **200**. Validate `return_url` against an allowlist everywhere it is used, otherwise it is an open redirect. |
| S9 | Scanner access codes are weak and reusable | Sample code is 8 hex characters. `access_code` comes back on list and detail, not only on create. `scan/auth/` needs a rate limit and a lockout. | Longer codes, show once, add a rotate route, and limit attempts per IP and per code. |

**Please confirm these on the server. They can't be tested from outside without a login:**

- [ ] Rate limits exist on `accounts/token/`, `register/`, `password-reset/`, `email-verify/resend/`, `scan/auth/`, `public/v1/support/` and `track-visit/`. No rate-limit headers were visible.
- [ ] Every `admins/*` and `ledger/admin/*` route rejects non-admins. The frontend's role check is only cosmetic.
- [ ] Organizer routes check ownership, so one organizer can't read or change another's events, orders or scanners.
- [ ] An organizer can't set `status=published`. The export's PATCH sample sends exactly that.
- [ ] Bank details: `account_number` is encrypted at rest, and `organizers/me/` and admin responses return it masked. The UI masks it, but the full number still reaches the browser.
- [ ] KYC files aren't reachable by a public `/media/` URL. `OrganizerDocument.file` gives the organizer a URL, while admin downloads go through an authenticated route.
- [ ] Uploads are checked on the server for real type and size. Reject SVG and HTML, and serve files with `Content-Disposition`. Frontend limits are 5 MB for images, 10 MB for KYC and 5 MB for CSV.
- [ ] Refund, withdrawal and approve actions are safe against double submits: a DB transaction, a status check with a row lock, and an `Idempotency-Key` where possible.
- [ ] Password reset, resend and register answers don't reveal whether an email exists. Document the password rules so the frontend can match them.
- [ ] Paytm refund webhook verifies its body signature. The export shows no signature header for it.

---

## 2. Payment flow (P0)

| # | Issue | What's needed |
|---|---|---|
| P1 | `pay/` response has no schema. The first call returns `provider_id`, a repeat returns `provider_key`. The unit of `amount` isn't documented. | Use one key name and document `amount` as rupees or paise. |
| P2 | `GET attendee/orders/{code}/` has no `expires_at`, `ticket_amount`, `convenience_fee`, `tax_amount` or `promo_discount`. `payment_breakdown` only appears after payment. | Return them for every status. Today the countdown survives only in the same browser tab session. |
| P3 | A failed payment cancels the order by webhook, so a retry fails. | Keep the order `reserved` until `expires_at`, so the buyer can retry. |
| P4 | A buyer can't see or drop an unpaid order: `reserved` and `expired` orders are in no `tab`. | Add a `pending` tab and `POST attendee/orders/{code}/release/`. |
| P5 | `promo_code` is accepted but not applied. | Add `POST attendee/promo/validate/` (`code`, `items`, returning the discount) and apply it on booking. The promo field is disabled until then. |
| P6 | Live schema for `attendee/orders/` doesn't list `tab`, but the export does and My Tickets depends on it. | Confirm `tab` works in production. |

Add to order detail: `payment_method`. Add to refund status: `refund_method`, `refund_reference`. Today the refund screen shows "original payment method" and the order code.

**Razorpay needs a real test.** Checkout is built for Razorpay but has only run against a fake script. Please provide test keys and confirm the webhook is configured for the frontend's domain.

---

## 3. Schema documentation (P1)

`/api/schema/` describes these as "No response body", so the frontend reads them with guessed keys. A wrong guess shows "—" rather than a wrong number. Please add serializers with `@extend_schema`, or share one sample response for each.

| Route | Keys the frontend currently tries |
|---|---|
| `admins/users/{id}/` | `organizer_profile`, `verification_docs`, `phone`, `city`, `last_login`, `bookings_count`, `gmv` |
| `admins/events/{id}/` | `EventDetail` plus `organizer_name`, `ticket_types[]`, `convenience_fee`, `platform_fee_percentage`, `featured_weight` |
| `admins/orders/{code}/` | `payment_breakdown`, `tickets[]`, `payment_id`, `event_details`, `buyer_phone` |
| `admins/refunds/analytics/` | Any numeric key |
| `ledger/*/entries`, `passbook` | `id`, `tx_type`, `credit`, `debit`, `amount`, `direction`, `event_title`, `order_code`, `created_at`, `description` |
| `ledger/organizer/balance/` | `balance`, `withdrawable_balance`, `total_earned`, `total_withdrawn` |
| `ledger/admin/balances/` | `id`, `name`, `account_type`, `balance` |
| `ledger/admin/settlement/` | `platform_total_earnings`, `organizer_balances`, `escrow` |
| `organizers/me/analytics/kpis/` | `total_revenue`, `total_tickets_sold`, `total_orders`, `total_events`, `upcoming_events` |
| `organizers/me/analytics/monthly-tickets-sales/` | `month`, `year`, `tickets_sold` |
| `events/{id}/sales-trend/` | `date`, `tickets_sold`, `revenue` |
| `events/{id}/checkin-stats/` | `total`, `checked_in`, `pending` |
| `events/{id}/invitations/` | `identity`, `name`, `status`. Documented wrongly as `Event`. The CSV column format is needed too. |
| `events/{id}/reviews/` | Documented wrongly as `Event` |
| `ticket/verify/`, `ticket/check-in/` | `detail`, `attendee`, `ticket_type`, `status`, `checked_in_at` |
| `scan/auth/` | `token` or `access`. Also document the token lifetime and how to renew it. |
| `scan/me/`, `scan/offline-mode/dataset/` | `name`, `event_title`, `uuid`, `checked_in`, `status`. Add a stable event id. |
| `public/v1/reviews/event/{id}/kpis/`, `refund/preview/`, `refund/status/`, `cancel/` | As in the export |

**Corrections needed in the export and schema:**

| Item | Problem |
|---|---|
| Base URL | Paths have junk prefixes (`/Tixello`, `/Tixoza-IP`), sample ids are baked into the paths and there is no `servers` block. |
| Logout | Export shows `GET /`. The real route is `POST accounts/logout/`. |
| `organizers/admin/publish/` | Export shows GET, the real route is POST. `organizer_id` is typed as integer, but ids are UUIDs. Confirm whether it takes the profile id or the user id. |
| ID types | Samples use integers, while the live routes use UUIDs. |
| Roles | Schema says `user`, `organizer`, `admin`. The sample PATCH says `organiser`. Older notes say `attendee`. Confirm the values. |
| Trailing slash | Paths without a slash 301-redirect, which breaks POST. The frontend always adds one. Fix the export. |
| Filters | Export and schema disagree on `organizers/me/orders/` (`status`, `event`, `created_at__date`), `public/v1/reviews/` (`event_id`) and `ledger/*` query params. |
| `AdminPlatformRule.amount_range` | Typed as string, but requests send `[min, null]`. Confirm the format, and say whether ranges may overlap and whether bounds are inclusive. |
| `refund_on_behalf_of` | Meaning and allowed values aren't documented. The UI offers `organizer` and `user`. |
| `doc_type` | No list of allowed values. The UI offers PAN, GST Certificate, Address Proof, Bank Proof and Other. |
| Number types | Money comes as a number on some routes and a string on others. Pagination is a DRF page, a cursor page or a plain array depending on the route. Please pick one for new routes. |
| 400 for scans | Add a `code` (`already_checked_in`, `wrong_event`, `voided`). Today the UI matches the text of `detail`. |
| Offline sync | `results[].status` has no failed state. Say what happens to wrong-event or voided tickets. |

---

## 4. Missing APIs: screens are blocked (P1)

### Admin: users and organizers

| Screen / action | Needed |
|---|---|
| Suspend with reason | `suspension_reason`, optional `suspended_until` on `admins/users/{id}/update/`, returned on list and detail |
| User booking history, activity log | `GET admins/users/{id}/orders/`, `GET admins/users/{id}/activity/` |
| Reject KYC | Rejected state with `rejection_reason`, or `POST admins/organizers/{id}/reject/` |
| Request documents | `POST admins/organizers/{id}/request-documents/` |
| Add organizer | `POST admins/organizers/` |
| Internal notes | `GET/POST admins/organizers/{id}/notes/` |
| Roles & Permissions | `GET/PATCH admins/roles/` |
| Audit log | `GET admins/audit-log/` with `actor`, `action`, `target`, `created_at`, paginated |
| Notifications bell | `GET organizers/me/notifications/`, an admin equivalent, and a mark-read `POST` |

### Admin: events

| Screen / action | Needed |
|---|---|
| Reject event | `POST admins/events/{id}/reject/` with `{reason}`, emailed to the organizer, and a `rejected` status. Today the UI uses `unpublished` with no reason. |
| Request changes | `POST admins/events/{id}/request-changes/` with `{items, message, deadline}` and a status |
| Cancel event | `POST admins/events/{id}/cancel/`. Only organizers have this. Say whether admin `status: cancelled` refunds orders. |
| Create event for an organizer | `POST admins/events/` with `organizer` |
| Note on status change | Optional `note` on `admins/events/{id}/update/` |
| Review checklist, permits | Documents on the event and per-item verification |
| Internal notes, sync log | `GET/POST admins/events/{id}/notes/` |
| Review timing | `submitted_at`, `reviewed_by`, `reviewed_at` |
| Organizer contact on detail | Email and phone in `admins/events/{id}/` |
| Archive (both roles) | `POST .../archive/` or an `archived` status |

### Categories

No category API exists, so Add, Edit and Delete are disabled. Needed: `GET/POST admins/categories/`, `PATCH/DELETE admins/categories/{id}/` with `{name, slug, description, icon, is_active}`, `event_count`, and `category_id` on `Event`. Today `category` is free text with inconsistent values (`music` in the docs, `Technology` live).

### Dashboard and finance

| Screen / action | Needed |
|---|---|
| Admin dashboard | `GET admins/dashboard/` with users, organizers, events by status, orders and gross volume. Today it is counted from full lists. |
| Booking activity chart | `GET admins/analytics/bookings/?range=` returning `[{date, bookings, gmv}]` |
| Revenue chart | `GET ledger/admin/revenue-series/` and an organizer equivalent |
| Transaction detail | `GET ledger/.../entries/{id}/`, or a guaranteed `order_code` on entries |
| Refund amount preview | `GET .../orders/{code}/refund/preview/` for organizer and admin |
| Resend tickets (admin) | `POST admins/orders/{code}/resend-email/` |
| Invoice | `GET .../orders/{code}/invoice/` as PDF |
| Excel/PDF export | `GET .../export/?format=`. The UI exports CSV of what's on screen. |
| Withdrawals | Return `rejection_reason`, a masked `payout_account` on admin rows, and `min_required` on the balance route |

### Organizer and attendee

| Screen / action | Needed |
|---|---|
| Becoming an organizer | `organizers/onboard/` must set `role` in the same transaction, and `accounts/me/` must show it at once. If the role comes from JWT claims, return fresh tokens from onboard. |
| Event fields in the design | `age_restriction`, `languages`, `booking_opens_at` |
| Scanners | PATCH route for `is_active`, so a scanner can be paused rather than deleted |
| Attachment caption | Route to edit it after upload |
| Per-ticket attendee names | `items[].attendees[]` on booking, and `buyer_phone` |
| Wallet passes | `GET attendee/tickets/{uuid}/wallet/{apple,google}/` |
| Ticket transfer | Needs a route if the feature stays |
| Google login | `accounts/google/` exists but isn't in the export. Send the flow details if it should be used. |

---

## 5. List data (P2)

Adding these fields avoids many requests:

| Route | Add |
|---|---|
| `admins/users/` | `organizer_profile {id, organization_name, is_verified, is_published}`, `is_verified` filter, `phone`, `bookings_count`, `gmv`. Organizers page makes one request per row today. |
| `admins/events/` | `category`, `city`, `venue`, `capacity`, `image`, `total_tickets_sold`, and an aggregate for category counts |
| `admins/orders/` | `quantity` |
| `admins/tickets/` | `event_title`, `order_code` |
| `organizers/me/events/` | `total_tickets_sold` |
| `organizers/me/orders/` | `buyer_email`, `event_id` |
| `organizers/me/orders/{code}/` | Per-ticket `status` |
| `reviews/` | `?order=<uuid>` filter |
| Stats | `GET admins/users/stats/` for counts. Frontend lists stop at 2,000 rows (20 pages of 100). |

---

## 6. Nice to have (P2)

- Interest count on event cards for the home banner.
- A shared list of cities, because `events/meta` only covers published public events.
- `created_at` on `PublicReview`, and confirmation of the ordering field.

---

## 7. Decisions needed from the product side

- `/terms`, `/refund-policy`, `/privacy` and other footer pages don't exist, and checkout links to the first two. Someone must supply the legal text.
- The admin footer and Users page say "Audit Trace Active" and "ISO/IEC 27001 Certified". No API backs these. Keep them only if true.
- Refund rules on the API (100% above 48h, 75% at 36 to 48h, 50% at 24 to 36h, none below 24h) replaced the old "7 days" text on the website. Confirm they are final.

---

## 8. Added after the QA report

The frontend now blocks these in the browser, but each rule must also be enforced on the server.

| Area | Needed |
|---|---|
| Events list | `status=upcoming` and `status=past` or `end_after`/`end_before` on `public/v1/events/`, plus a total count. Trending and featured should exclude ended events. |
| Search | `q` doesn't match organizer names. Add the organization name if organizers should be searchable. |
| `events/meta` | `city_counts` comes back empty live, so the city popup shows no counts. Confirm the expected data. |
| Ticket tiers | Refuse `price < 0` and `quantity < 1`. Confirm whether sale end may equal event start. |
| Submit for review | Refuse `status=pending_approval` when an event has no `image` or no ticket tier. Confirm an image-only multipart PATCH works. |
| Withdrawals | Refuse when `payout_status` isn't `verified`. Always return `withdrawable_balance` and `total_withdrawn`, and expose the minimum payout. |
| Organizer profile | Validate `tax_id` (PAN or GSTIN), payout names, account number and IFSC. Existing bad rows need a data cleanup. |
| Scanners | Return 400 on a duplicate name within an event. Existing duplicates need a cleanup decision. |
| Organizer events list | Add `total_tickets_sold`. |
| Attendee notifications | `GET accounts/me/notifications/`, `POST .../{id}/read/`, `POST .../read-all/` |
| Account deletion | Delete route with a confirmation step. The fake flow was removed and Settings links to `/help`. |
| Account status | `is_active` on `UserProfile` |
| Coordinates | Live events have null `latitude`/`longitude`, so no map shows. Code Summit's stored address also has a pincode that doesn't match Indore. |

---

## 9. New organizer flow (Figma "Organizer side pages")

The organizer area moved to `/organizer` and the admin portal to `/admin`. These are what the new screens need. Controls without an API are disabled with "Coming soon", and the stub functions are in `src/lib/organizer-flow/missing.ts`.

| Screen | Needed |
|---|---|
| Dashboard stats | Document the `organizers/me/analytics/kpis/` body, and add `average_rating`, `avg_attendance_rate` (check-ins ÷ sold) and `avg_event_revenue`. Attendance currently shows sold ÷ capacity. |
| Events list | `total_tickets_sold` and `tags` (as a list) on `organizers/me/events/` rows. Dashboard cards fetch each event's detail for now. |
| Orders | `event_id` and `buyer_email` on `organizers/me/orders/` rows. Event pages match orders by event title today, so two events with the same title share orders. |
| Cancel one order | `POST organizers/me/orders/{code}/cancel/` that voids the tickets. The Cancel button is disabled. |
| Refund / cancel reason | `reason` is required (5–500 chars) but the design has no field, so the dialogs add one. Make it optional, or keep it and update the design. |
| Bulk refund preview | `GET organizers/me/events/{id}/cancel/preview/` with `{paid_orders, refund_total}` |
| Event revenue | `gross_revenue` and `net_revenue` on the event detail (and say what `revenue` means). Net is summed from up to 25 order breakdowns now. |
| Sales trend | Document the `sales-trend/` body and accept a range. Add `net_revenue` per day. |
| Publish toggle | Organizers can only submit for review. The design shows a free publish switch; confirm the intended rule. |
| Scanners | Always include `access_code` in the list, and add a PATCH for `is_active`. |
| Gallery | Refuse an 11th photo on the server, and document the `attachments/add/` response. |
| Reviews | `avg_rating` and `count` on `organizers/me/events/{id}/reviews/` (documented wrongly as `Event`). |
| Payouts | `pending_settlement`, `next_payout_at` and `min_payout` on the balance route. `method` and a masked destination on withdrawal rows. Return `rejection_reason`. |
| UPI payouts | `POST organizers/me/payout/upi/verify/` returning `{vpa, recipient_name, bank_name}`, and `account_type: "upi"` with `vpa` on `PATCH organizers/me/` |
| KYC | A KYC `status` (submitted, verified, rejected), per-document `status` and `rejection_reason`, original `file_name`, the list of allowed `doc_type` values, the required document count, and the upload size limit (the page enforces 5 MB). |
| Organizer profile | `created_at` on `organizers/me/` ("Organizer since"). |
| Create event | A `country` field; Excel guest lists (CSV only today); a documented invitations upload response; one call that creates the event with its tiers, or a server-side check before `pending_approval`. Document the default sales start and whether a tier with sales can be deleted. |
| Thumbnail | A way to remove an event image (it can only be replaced). |
| Sign-up role | See 9.1. |

### 9.1 Role on sign-up (Attendee / Organizer)

The sign-up form now asks "Attendee" or "Organizer" (and the organization name for an organizer), and
`POST accounts/register/` sends them:

```json
{ "name": "Harshil Munjapara", "email": "…", "password": "…", "phone": "…", "role": "attendee" | "organizer", "organization_name": "…" }
```

`organization_name` is only sent with `"role": "organizer"`. The product asks for `POST organizers/onboard/` to run right
after an organizer signs up, but onboard needs a Bearer token and register returns none (login is refused until the
email is verified). So today the frontend keeps the choice and the name in the browser and calls `organizers/onboard/`
itself on the first login with that email. Either of these would let it happen at sign-up instead:

- **Preferred:** when register gets `"role": "organizer"` with an `organization_name`, create the organizer profile in
  the same request (the same work as `organizers/onboard/`). The account still has to verify its email before it can
  log in, so nothing is reachable early.
- Or return a short-lived token from register that only allows `organizers/onboard/`.

Today the backend drops `role` without a word (checked with an invalid request: no field error, even for `"role": 12345`), so the choice is only remembered in the browser that signed up. Needed:

- Accept `role` on register, allowing only `"attendee"` or `"organizer"`; refuse anything else with a field error. It must never grant an admin or staff role.
- Do **not** make the account an organizer at sign-up. Store it as the person's intent (for example `signup_role`), because an organizer still has to verify their email and create an organization through `POST organizers/onboard/` (name, then KYC and payouts).
- Return it on `GET accounts/me/` as `"signup_role": "attendee" | "organizer"`. The frontend reads it after login: an attendee whose `signup_role` is `"organizer"` is taken straight to the "Become an organizer" form, on any device.
- Optional: clear it, or ignore it, once `organizers/onboard/` has succeeded.

---

## 10. Routes the frontend deliberately doesn't call

| Route | Reason |
|---|---|
| `attendee/webhooks/payment/`, `webhooks/razorpay/refund/`, `webhooks/paytm/refund/` | Gateway to server only |
| `organizers/public/`, `organizers/public/{slug}/` | Legacy duplicates of `public/v1/organizers/`. Can be retired. |
| `accounts/users/{id}/` | See S1 |
| `public/v1/events/{slug}/tickets/` | Event detail already returns `availability`, and booking checks live stock |
| `health/` | Monitoring only |

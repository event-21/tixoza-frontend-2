# TixOza: API Requests for Backend

For the backend developer. What the frontend still needs, in three parts: endpoints that don't exist yet, changes to existing endpoints, and response bodies that need documenting. Security and infrastructure items are in part D. `docs/BACKEND_REQUIREMENTS.md` has the full background for each item.

**Status:** every request in the Postman collection (`Tixoza.postman.json`, 128 requests) is already wired in the frontend. The two exceptions are deliberate: the collection's "Logout User" entry (`GET /`, while the real route is `POST accounts/logout/`) and `health`. The collection adds no new routes. Only 13 of its 134 saved examples have a response body, so the shapes in part C are still unknown.

**Conventions in the examples:** all ids are UUIDs, amounts are decimal strings in rupees, and times are ISO 8601 with offset. Request and response bodies in parts A and B are **proposals**: the field names are what the frontend already reads, so matching them means no frontend change. Where an example says `// …`, the existing fields stay as they are.

## Summary

| Part | Items | Priority |
|---|---|---|
| A. Missing endpoints | 26 items | Organizer items first, then attendee, then admin |
| B. Changes to existing endpoints | 41 | Payment and organizer items first |
| C. Response bodies to document | 22 | Needed before real-data testing |
| D. Security and configuration | 9 | Before launch |

---

## A. Missing endpoints

### A1. Organizer

**A1.1 Cancel a single order.** Screen: Event Detail → Orders → Cancel (disabled today).

`POST organizers/me/orders/{order_code}/cancel/`

```json
Request:  { "reason": "Buyer asked to cancel" }
Response 200:
{
  "order_code": "TXL-20260120-6BEF9",
  "status": "cancelled",
  "tickets_voided": 2,
  "refund_request_id": null
}
```
400 when the order isn't `paid` or `reserved`. Voids the tickets so their QR codes stop working.

**A1.2 Bulk refund preview.** Screen: Bulk Refund and Cancel Event dialogs ("12 paid orders totalling ₹14,988").

`GET organizers/me/events/{event_id}/cancel/preview/`

```json
Response 200:
{ "paid_orders": 12, "refund_total": "14988.00", "currency": "INR" }
```

**A1.3 Refund preview for one order** (organizer and admin). Screen: Refund dialog shows the order total today, not the refund.

`GET organizers/me/orders/{order_code}/refund/preview/` and `GET admins/orders/{order_code}/refund/preview/`

```json
Response 200:
{
  "order_code": "TXL-20260328-15659",
  "refund_amount": "998.00",
  "breakdown": { "ticket_amount": "998.00", "convenience_fee": "0.00", "platform_fee": "39.92", "gateway_fee": "23.55" },
  "currency": "INR"
}
```

**A1.4 Verify a UPI ID.** Screen: Organizer Profile → Payout Settings → UPI (disabled today).

`POST organizers/me/payout/upi/verify/`

```json
Request:  { "vpa": "musicworld@okhdfcbank" }
Response 200:
{ "vpa": "musicworld@okhdfcbank", "recipient_name": "MusicWorld Events LLP", "bank_name": "HDFC Bank", "verified": true }
Response 400: { "vpa": ["UPI ID not found."] }
```

**A1.5 Organizer notifications.** Screen: header bell (empty today).

`GET organizers/me/notifications/` (paginated), `POST organizers/me/notifications/{id}/read/`, `POST organizers/me/notifications/read-all/`

```json
Response 200:
{
  "count": 1, "next": null, "previous": null,
  "results": [
    {
      "id": "6c0f…",
      "kind": "event_approved",
      "title": "Garba Night is live",
      "body": "Your event was approved and is now on sale.",
      "link": "/organizer/events/7a3f1737-…",
      "is_read": false,
      "created_at": "2026-11-06T10:15:00+05:30"
    }
  ]
}
```

**A1.6 Pause a scanner and rotate its code.** Screen: Event Detail → Scanner.

`PATCH organizers/me/events/{event_id}/scanners/{id}/` with `{ "is_active": false }`

`POST organizers/me/events/{event_id}/scanners/{id}/rotate-code/` → `{ "id": "…", "access_code": "Q7M2X9KD" }`

**A1.7 Remove an event image.** Screen: Uploads and wizard (the thumbnail can only be replaced today).

`DELETE organizers/me/events/{event_id}/image/` → 204

**A1.8 Archive an event.** Screen: Events list.

`POST organizers/me/events/{event_id}/archive/` → `{ "id": "…", "status": "archived" }`. Also accept `?status=archived` on the list.

### A2. Attendee

**A2.1 Validate a promo code.** Screen: checkout (promo field disabled today).

`POST attendee/promo/validate/`

```json
Request:
{ "code": "INDIE2026", "items": [{ "ticket_type": "6b69e998-…", "quantity": 2 }] }
Response 200:
{ "code": "INDIE2026", "valid": true, "discount": "200.00", "message": "₹200 off applied" }
Response 400: { "code": ["This code has expired."] }
```
`attendee/book/` must then apply it and return `promo_discount`.

**A2.2 Release an unpaid reservation.** Screen: My Tickets (unpaid orders can't be found or dropped).

`POST attendee/orders/{order_code}/release/` → `{ "order_code": "…", "status": "cancelled" }`

**A2.3 Attendee notifications.** Screen: Account → Notifications (empty today).

`GET accounts/me/notifications/`, `POST accounts/me/notifications/{id}/read/`, `POST accounts/me/notifications/read-all/`. Same item shape as A1.5.

**A2.4 Delete account.** Screen: Settings (links to Help today).

`POST accounts/me/delete/`

```json
Request:  { "password": "…", "reason": "optional" }
Response 202: { "detail": "Your account will be deleted in 7 days. Log in to cancel." }
```

**A2.5 Invoice PDF.** Screen: Orders → GST Invoice, Finance → Invoice.

`GET attendee/orders/{order_code}/invoice/`, `GET organizers/me/orders/{order_code}/invoice/`, `GET admins/orders/{order_code}/invoice/` → `application/pdf`

**A2.6 Wallet passes.** Screen: Confirmation (Apple and Google Wallet buttons disabled).

`GET attendee/tickets/{ticket_uuid}/wallet/apple/` (`.pkpass`) and `.../wallet/google/` → `{ "save_url": "https://pay.google.com/gp/v/save/…" }`

### A3. Admin

**A3.1 Dashboard.** Screen: Admin dashboard (counted from full lists today, capped at 2,000 rows).

`GET admins/dashboard/`

```json
Response 200:
{
  "users": 1240, "organizers": 38,
  "events": 214, "events_by_status": { "draft": 12, "pending_approval": 5, "published": 160, "unpublished": 9, "cancelled": 28 },
  "orders": 5320, "gross_volume": "1845000.00",
  "pending_refunds": 4, "pending_withdrawals": 3
}
```

**A3.2 Booking and revenue series.** Screens: Admin booking chart, Finance revenue chart, organizer Sales charts.

`GET admins/analytics/bookings/?range=30d`, `GET ledger/admin/revenue-series/?range=30d`, `GET ledger/organizer/revenue-series/?range=30d`

```json
Response 200:
{ "range": "30d", "series": [{ "date": "2026-11-01", "bookings": 18, "gmv": "21400.00", "net": "19850.00" }] }
```

**A3.3 Ledger entry detail.** Screen: Finance → Transaction detail.

`GET ledger/admin/entries/{id}/` and `GET ledger/organizer/passbook/{id}/` → one entry (shape as in C1) plus `order_code`.

**A3.4 Full exports.** Screen: Export buttons (CSV of the visible page today).

`GET admins/{users|events|orders}/export/?format=csv|xlsx&<same filters as the list>` → file

**A3.5 Resend tickets as admin.** `POST admins/orders/{order_code}/resend-email/` → `{ "detail": "Tickets sent to …" }`

**A3.6 Audit log.** `GET admins/audit-log/` (paginated)

```json
{ "results": [{ "id": "…", "actor": "admin@tixoza.com", "action": "event.approve", "target": "Garba Night", "target_id": "…", "created_at": "…" }] }
```

**A3.7 Roles and permissions.** `GET admins/roles/`, `PATCH admins/roles/{id}/` with `{ "permissions": ["events.approve", "refunds.approve"] }`

**A3.8 User history.** `GET admins/users/{id}/orders/` (paginated orders) and `GET admins/users/{id}/activity/` (paginated audit items)

**A3.9 User counts.** `GET admins/users/stats/` → `{ "total": 1240, "active": 1200, "suspended": 40, "organizers": 38, "pending_verification": 6 }`

**A3.10 Organizer review actions.**
- `POST admins/organizers/{id}/reject/` with `{ "reason": "…" }`
- `POST admins/organizers/{id}/request-documents/` with `{ "documents": ["PAN Card"], "message": "…" }`
- `POST admins/organizers/` with `{ "email", "name", "organization_name" }` (create)
- `GET/POST admins/organizers/{id}/notes/` with `{ "body": "…" }`

**A3.11 Event review actions.**
- `POST admins/events/{id}/reject/` with `{ "reason": "…" }`, giving status `rejected`
- `POST admins/events/{id}/request-changes/` with `{ "items": ["Add a refund policy"], "message": "…", "deadline": "2026-11-20" }`
- `POST admins/events/{id}/cancel/` with `{ "reason": "…", "cancel_event": true }`
- `POST admins/events/` with `{ "organizer": "<uuid>", … }` (create for an organizer)
- `GET/POST admins/events/{id}/notes/`

**A3.12 Categories.** Screen: Admin → Categories (read-only today).

`GET/POST admins/categories/`, `PATCH/DELETE admins/categories/{id}/`

```json
{ "id": "…", "name": "Music", "slug": "music", "description": "Concerts and gigs", "icon": "music", "is_active": true, "event_count": 42 }
```
Plus `category_id` on Event instead of free text.

---

## B. Changes to existing endpoints

### B1. Payment and orders (attendee)

| Endpoint | Change | Example |
|---|---|---|
| `POST attendee/orders/{code}/pay/` | One key name for the Razorpay key; document the unit of `amount` | `"provider_key": "rzp_live_…", "amount": "1020.00"` (rupees) |
| `GET attendee/orders/{code}/` | Return pricing and expiry for every status | `"expires_at", "ticket_amount", "convenience_fee", "tax_amount", "promo_discount", "payment_method": "upi"` |
| Payment webhook | Keep the order `reserved` after a failed payment, until `expires_at`, so the buyer can retry; answer 200 instead of 302 | — |
| `GET attendee/orders/` | Confirm `tab` works in production; add `tab=pending` for reserved orders | `?tab=pending` |
| `GET attendee/orders/{code}/refund/status/` | Add refund source and reference | `"refund_method": "upi", "refund_reference": "rfnd_SNtENDzZiW07V2"` |
| `POST attendee/book/` | Optional buyer phone and per-ticket attendees | `"buyer_phone": "+919876543210", "items": [{ "ticket_type": "…", "quantity": 2, "attendees": [{ "name": "…", "email": "…" }] }]` |

### B2. Organizer

| Endpoint | Change | Example |
|---|---|---|
| `GET organizers/me/events/` | Add sales count; return `tags` as a list | `"total_tickets_sold": 2, "tags": ["Garba", "Navratri"]` |
| `GET organizers/me/events/{id}/` | Revenue split | `"gross_revenue": "998.00", "net_revenue": "934.53"` |
| `GET organizers/me/orders/` | Event id and buyer email on rows; confirm `status`, `event`, `created_at__date` filters | `"event_id": "7a3f…", "buyer_email": "a@b.in"` |
| `GET organizers/me/orders/{code}/` | Per-ticket status and price | `"tickets": [{ "uuid": "…", "status": "active", "price": "499.00" }]` |
| `POST …/orders/{code}/refund/`, `POST …/events/{id}/cancel/` | Make `reason` optional (the design has no field), or keep it and we keep the extra field | — |
| `PATCH organizers/me/events/{id}/` | Organizers can only move drafts to `pending_approval`; confirm that's intended, as the design shows a free publish switch | — |
| `POST organizers/me/events/` | Add `country`; accept `.xlsx` guest lists, or document CSV-only | `"country": "India"` |
| `POST …/invitations/upload/` | Document the response | `{ "added": 248, "skipped_invalid": 2, "duplicates": 0 }` |
| `POST …/attachments/add/` | Refuse an 11th photo; return the created attachments | `[{ "id": "…", "file": "https://…", "order": 4 }]` |
| `GET …/scanners/` | Always include `access_code` | — |
| `GET …/events/{id}/reviews/` | Fix its schema (documented as Event); add totals | `{ "avg_rating": 4.5, "count": 2, "results": [ … ] }` |
| `GET …/events/{id}/sales-trend/` | Accept a range; add net per day | `?range=7d` → `[{ "date": "2026-11-01", "tickets_sold": 2, "revenue": "998.00", "net_revenue": "934.53" }]` |
| `GET ledger/organizer/balance/` | Payout facts | `"withdrawable_balance": "12450.00", "total_withdrawn": "0.00", "min_payout": "500.00", "pending_settlement": "2300.00", "next_payout_at": "2026-11-15"` |
| `GET organizers/me/withdrawals/` | Method, masked destination, rejection reason | `"method": "bank_account", "destination": "HDFC Bank ••••4521", "rejection_reason": "…"` |
| `GET organizers/me/` | Since date, KYC status, masked account | `"created_at": "…", "kyc_status": "submitted", "payout_account": { "account_number": "••••••7890", … }` |
| `PATCH organizers/me/` | Accept UPI payouts; validate tax id (PAN/GSTIN), names, account number, IFSC | `"payout_account": { "account_type": "upi", "vpa": "musicworld@okhdfcbank" }` |
| `POST organizers/onboard/` | Set `role` to organizer in the same transaction, or return fresh tokens | `{ "organizer": { … }, "access": "…", "refresh": "…" }` |
| `POST organizers/me/docs/` | Allowed `doc_type` values, original file name, per-document status, 5 MB limit | `"file_name": "PAN.pdf", "status": "rejected", "rejection_reason": "Blurred"` |
| `POST organizers/me/withdrawals/` | Refuse when `payout_status` isn't `verified` | — |

### B3. Admin and platform

| Endpoint | Change | Example |
|---|---|---|
| `GET admins/users/` | Organizer summary on rows; `is_verified` filter | `"organizer_profile": { "id": "…", "organization_name": "…", "is_verified": false, "is_published": true }, "bookings_count": 12, "gmv": "8400.00"` |
| `PATCH admins/users/{id}/update/` | Suspension reason | `"suspension_reason": "Chargebacks", "suspended_until": null` |
| `GET admins/events/` | Card fields | `"category", "city", "venue", "capacity", "image", "total_tickets_sold"` |
| `PATCH admins/events/{id}/update/` | Optional note emailed to the organizer; say whether `cancelled` refunds orders | `"note": "Approved with changes"` |
| `GET admins/orders/` | Quantity on rows | `"quantity": 2` |
| `GET admins/tickets/` | Event and order code on rows | `"event_title": "…", "order_code": "TXL-…"` |
| `GET admins/withdrawals/` | Rejection reason and masked destination | as B2 |
| `admins/settings/platform-rules/` | Confirm `amount_range` format; refuse overlapping ranges; say whether bounds are inclusive | `"amount_range": [601, 1000]` |
| `POST organizers/admin/publish/` | Confirm it takes the organizer profile UUID (schema says integer) | `{ "organizer_id": "<uuid>", "publish": true }` |
| `public/v1/events/` | Upcoming/past filter and a total count; trending and featured should drop ended events | `?status=upcoming` → `{ "count": 12, … }` |
| `public/v1/reviews/` | Confirm the `event_id` filter; add `created_at` to rows | — |
| `public/v1/events/meta/` | `city_counts` is empty live; confirm | — |
| `GET accounts/users/{id}/` | Require auth and drop `email` (see D1) | — |
| `GET accounts/me/` | `is_active`; confirm role values (`user`, `organizer`, `admin`) | — |
| Scanner 400s | A machine-readable `code` | `{ "detail": "…", "code": "already_checked_in" }` (or `wrong_event`, `voided`) |
| `POST scan/offline-mode/sync/` | A failed state per result | `{ "uuid": "…", "status": "failed", "message": "Voided ticket" }` |

---

## C. Response bodies to document

These return data, but neither the OpenAPI export nor the Postman collection shows a body, so the frontend reads them with guessed keys and shows "—" when a guess misses. Please save one real response for each in the Postman collection, or add serializers to `/api/schema/`.

| Endpoint | Keys the frontend reads today |
|---|---|
| `GET organizers/me/analytics/kpis/` | `total_revenue`, `total_tickets_sold`, `total_orders`, `total_events`, `upcoming_events` |
| `GET organizers/me/analytics/monthly-tickets-sales/` | `month`, `year`, `tickets_sold` |
| `GET organizers/me/events/{id}/sales-trend/` | `date`, `tickets_sold`, `revenue` |
| `GET organizers/me/events/{id}/checkin-stats/` | `total`, `checked_in`, `pending` |
| `GET organizers/me/events/{id}/invitations/` | `identity` (email), `name`, `status`, `id` |
| `POST …/ticket/verify/` and `…/ticket/check-in/` | `detail`, `attendee`, `ticket_type`, `status`, `checked_in_at` |
| `GET ledger/organizer/balance/` | `balance`, `withdrawable_balance`, `total_credits`, `total_debits` |
| `GET ledger/organizer/passbook/`, `GET ledger/admin/entries/` | `id`, `tx_type`, `credit`, `debit`, `amount`, `direction`, `event_title`, `order_code`, `created_at`, `description`; also the full `tx_type` list and whether amounts are signed |
| `GET ledger/admin/balances/` | `id`, `name`, `account_type`, `balance` |
| `GET ledger/admin/settlement/` | `platform_total_earnings`, `organizer_balances`, `escrow` |
| `GET admins/users/{id}/` | `organizer_profile`, `verification_docs`, `phone`, `city`, `last_login` |
| `GET admins/events/{id}/` | Event detail plus `organizer_name`, `ticket_types[]`, `convenience_fee`, `platform_fee_percentage`, `featured_weight` |
| `GET admins/orders/{code}/` | `payment_breakdown`, `tickets[]`, `payment_id`, `event_details` |
| `GET admins/refunds/analytics/` | Any numeric totals |
| `POST scan/auth/` | `token` or `access`; also the token lifetime and how to renew it |
| `GET scan/me/` | `name`, `event_title`, event id, counts |
| `GET scan/offline-mode/dataset/` | `uuid`, `checked_in`, `status` |
| `GET public/v1/reviews/event/{id}/kpis/` | `average_rating`, `total_reviews`, `rating_percentages` |
| `GET attendee/orders/{code}/refund/preview/` and `/refund/status/` | As documented in the export text, without a sample |
| `POST attendee/orders/{code}/cancel/` | `refund_request_id`, `status`, `estimated_refund`, `message` |
| `POST attendee/orders/{code}/pay/` | All three cases: first call, repeat call, free order |
| `GET public/v1/faqs/` | `question`, `answer`, `category`, `order` (live returns an empty list) |

---

## D. Security and configuration

| # | Item | Change |
|---|---|---|
| D1 | `GET accounts/users/{id}/` is public and returns `email` and `role` | Require auth; remove `email` |
| D2 | The Postman collection contains a shared password and personal emails | Change those passwords if the accounts are real; scrub the collection |
| D3 | JWTs must live in browser storage | Refresh token in an `HttpOnly; Secure; SameSite=Lax` cookie, short-lived access token, CSRF protection |
| D4 | No HSTS on the API | Add `Strict-Transport-Security` in nginx |
| D5 | CORS allows every origin | Allow only production, staging and localhost |
| D6 | `/api/schema/`, `/api/docs/`, `/api/redoc/` are public | Staff-only or off in production |
| D7 | Django admin on the public domain | Restrict by IP/VPN; 2FA for staff |
| D8 | `return_url` on payment is client-controlled | Allowlist it; answer webhooks with 200 |
| D9 | Scanner access codes are short and returned in lists | Longer codes, show once, rotate route (A1.6), rate limit `scan/auth/` |

Please also confirm on the server, since this can't be tested from outside: rate limits on login, register, password reset, resend, scanner login, support and track-visit; admin routes refuse non-admins; organizers can't touch other organizers' data; bank numbers are encrypted at rest; KYC files aren't public `/media/` URLs; uploads are type-checked server-side; refund, withdrawal and approve actions are safe against double submits.

# TixOza: API Changes for Backend

## 1. URL changes

| Current | Required |
|---|---|
| Postman "Logout User": `GET /` | `POST accounts/logout/` |
| Postman "Publish Org": `GET organizers/admin/publish/` | `POST organizers/admin/publish/` with body `{ "organizer_id": "<uuid>", "publish": true }` |
| Base URL prefixes `{{Tixello}}`, `{{Tixoza-IP}}` | One base: `{{base_url}}/api/` |
| Sample ids in paths (`events/36/`, `orders/TXL-20260120-6BEF9/`) | Path variables: `events/{event_id}/`, `orders/{order_code}/` (all ids are UUIDs) |
| URLs without trailing slash (301 redirect breaks POST) | Every URL ends with `/` |
| `organizers/public/`, `organizers/public/{slug}/` | Remove; use `public/v1/organizers/` and `public/v1/organizers/{slug}/` |
| `accounts/users/{id}/` (public) | Require login |
| `public/v1/reviews/` | Add query `?event_id=<uuid>` |
| `attendee/orders/` | Keep `?tab=upcoming\|past\|cancelled`, add `?tab=pending` |
| `organizers/me/orders/` | Support `?status=`, `?event=<uuid>`, `?created_at__date=YYYY-MM-DD`, `?search=` |
| `public/v1/events/` | Add `?status=upcoming\|past` |
| `organizers/me/events/{event_id}/sales-trend/` | Add `?range=7d\|30d` |
| `ledger/organizer/passbook/`, `ledger/admin/entries/` | Support `?tx_type=`, `?event_id=`, `?date_from=`, `?date_to=`, `?page=`, `?page_size=`, `?search=` |

## 2. New APIs

### Organizer

**Cancel one order**: `POST organizers/me/orders/{order_code}/cancel/`

```json
Request: { "reason": "Buyer asked to cancel" }
Response:
{ "order_code": "TXL-20260120-6BEF9", "status": "cancelled", "tickets_voided": 2 }
```

**Bulk refund preview**: `GET organizers/me/events/{event_id}/cancel/preview/`

```json
{ "paid_orders": 12, "refund_total": "14988.00", "currency": "INR" }
```

**Order refund preview**: `GET organizers/me/orders/{order_code}/refund/preview/`

```json
{
  "order_code": "TXL-20260328-15659",
  "refund_amount": "998.00",
  "breakdown": { "ticket_amount": "998.00", "convenience_fee": "0.00", "platform_fee": "39.92", "gateway_fee": "23.55" },
  "currency": "INR"
}
```

**Verify UPI ID**: `POST organizers/me/payout/upi/verify/`

```json
Request: { "vpa": "musicworld@okhdfcbank" }
Response:
{ "vpa": "musicworld@okhdfcbank", "recipient_name": "MusicWorld Events LLP", "bank_name": "HDFC Bank", "verified": true }
Error 400: { "vpa": ["UPI ID not found."] }
```

**Notifications**: `GET organizers/me/notifications/`

```json
{
  "count": 1, "next": null, "previous": null,
  "results": [
    {
      "id": "6c0f1d2e-…",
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

**Mark notification read**: `POST organizers/me/notifications/{id}/read/` → `{ "id": "6c0f1d2e-…", "is_read": true }`

**Mark all read**: `POST organizers/me/notifications/read-all/` → `{ "updated": 5 }`

**Pause scanner**: `PATCH organizers/me/events/{event_id}/scanners/{id}/`

```json
Request: { "is_active": false }
Response:
{ "id": "…", "name": "Main Gate", "access_code": "E8B0C384", "is_active": false, "created_at": "…", "last_login": null }
```

**Rotate scanner code**: `POST organizers/me/events/{event_id}/scanners/{id}/rotate-code/`

```json
{ "id": "…", "access_code": "Q7M2X9KD" }
```

**Remove event image**: `DELETE organizers/me/events/{event_id}/image/` → 204, no body

**Archive event**: `POST organizers/me/events/{event_id}/archive/`

```json
{ "id": "7a3f1737-…", "status": "archived" }
```

**Organizer invoice**: `GET organizers/me/orders/{order_code}/invoice/` → PDF file

### Attendee

**Validate promo code**: `POST attendee/promo/validate/`

```json
Request: { "code": "INDIE2026", "items": [{ "ticket_type": "6b69e998-…", "quantity": 2 }] }
Response:
{ "code": "INDIE2026", "valid": true, "discount": "200.00", "message": "₹200 off applied" }
Error 400: { "code": ["This code has expired."] }
```

**Release unpaid order**: `POST attendee/orders/{order_code}/release/`

```json
{ "order_code": "TXL-20260328-16845", "status": "cancelled" }
```

**Notifications**: `GET accounts/me/notifications/`, `POST accounts/me/notifications/{id}/read/`, `POST accounts/me/notifications/read-all/`. Same responses as the organizer notifications.

**Delete account**: `POST accounts/me/delete/`

```json
Request: { "password": "…", "reason": "optional" }
Response 202: { "detail": "Your account will be deleted in 7 days. Log in to cancel." }
```

**Invoice**: `GET attendee/orders/{order_code}/invoice/` → PDF file

**Apple Wallet pass**: `GET attendee/tickets/{ticket_uuid}/wallet/apple/` → `.pkpass` file

**Google Wallet pass**: `GET attendee/tickets/{ticket_uuid}/wallet/google/`

```json
{ "save_url": "https://pay.google.com/gp/v/save/…" }
```

### Admin

**Dashboard**: `GET admins/dashboard/`

```json
{
  "users": 1240,
  "organizers": 38,
  "events": 214,
  "events_by_status": { "draft": 12, "pending_approval": 5, "published": 160, "unpublished": 9, "cancelled": 28 },
  "orders": 5320,
  "gross_volume": "1845000.00",
  "pending_refunds": 4,
  "pending_withdrawals": 3
}
```

**Booking chart**: `GET admins/analytics/bookings/?range=30d`

```json
{ "range": "30d", "series": [{ "date": "2026-11-01", "bookings": 18, "gmv": "21400.00" }] }
```

**Revenue chart**: `GET ledger/admin/revenue-series/?range=30d` and `GET ledger/organizer/revenue-series/?range=30d`

```json
{ "range": "30d", "series": [{ "date": "2026-11-01", "gross": "21400.00", "net": "19850.00" }] }
```

**Ledger entry detail**: `GET ledger/admin/entries/{id}/` and `GET ledger/organizer/passbook/{id}/`

```json
{
  "id": "…",
  "tx_type": "TICKET_SALE",
  "account_type": "ORGANIZER",
  "amount": "998.00",
  "direction": "credit",
  "order_code": "TXL-20260328-15659",
  "event_id": "7a3f1737-…",
  "event_title": "Garba Night",
  "description": "Ticket sale",
  "created_at": "2026-11-06T10:15:00+05:30"
}
```

**Export**: `GET admins/users/export/`, `GET admins/events/export/`, `GET admins/orders/export/` with `?format=csv|xlsx` and the list filters → file

**Resend tickets**: `POST admins/orders/{order_code}/resend-email/`

```json
{ "detail": "Tickets sent to buyer@example.com" }
```

**Admin invoice**: `GET admins/orders/{order_code}/invoice/` → PDF file

**Audit log**: `GET admins/audit-log/`

```json
{
  "count": 1, "next": null, "previous": null,
  "results": [{ "id": "…", "actor": "admin@tixoza.com", "action": "event.approve", "target": "Garba Night", "target_id": "…", "created_at": "…" }]
}
```

**Roles**: `GET admins/roles/`

```json
[{ "id": "…", "name": "Support", "permissions": ["events.view", "refunds.approve"] }]
```

**Update role**: `PATCH admins/roles/{id}/` with `{ "permissions": ["events.approve"] }` → the role object

**User orders**: `GET admins/users/{user_id}/orders/` → paginated, same rows as `admins/orders/`

**User activity**: `GET admins/users/{user_id}/activity/` → paginated, same rows as the audit log

**User counts**: `GET admins/users/stats/`

```json
{ "total": 1240, "active": 1200, "suspended": 40, "organizers": 38, "pending_verification": 6 }
```

**Reject organizer KYC**: `POST admins/organizers/{id}/reject/`

```json
Request: { "reason": "PAN card is blurred" }
Response: { "id": "…", "kyc_status": "rejected", "rejection_reason": "PAN card is blurred" }
```

**Request documents**: `POST admins/organizers/{id}/request-documents/`

```json
Request: { "documents": ["PAN Card"], "message": "Please upload a clear copy." }
Response: { "detail": "Request sent to the organizer." }
```

**Create organizer**: `POST admins/organizers/`

```json
Request: { "email": "owner@example.com", "name": "Akshil Shah", "organization_name": "MusicWorld Events" }
Response 201: { "id": "…", "user_id": "…", "organization_name": "MusicWorld Events", "is_verified": false }
```

**Organizer notes**: `GET/POST admins/organizers/{id}/notes/`

```json
{ "id": "…", "author": "admin@tixoza.com", "body": "Called the organizer.", "created_at": "…" }
```

**Reject event**: `POST admins/events/{event_id}/reject/`

```json
Request: { "reason": "Missing refund policy" }
Response: { "id": "…", "status": "rejected", "rejection_reason": "Missing refund policy" }
```

**Request event changes**: `POST admins/events/{event_id}/request-changes/`

```json
Request: { "items": ["Add a refund policy"], "message": "…", "deadline": "2026-11-20" }
Response: { "id": "…", "status": "changes_requested" }
```

**Cancel event (admin)**: `POST admins/events/{event_id}/cancel/`

```json
Request: { "reason": "Venue unavailable", "cancel_event": true }
Response: { "id": "…", "status": "cancelled", "orders_refunded": 12, "refund_total": "14988.00" }
```

**Create event for an organizer**: `POST admins/events/` with the organizer event fields plus `"organizer": "<uuid>"` → the created event

**Event notes**: `GET/POST admins/events/{event_id}/notes/` → same shape as organizer notes

**Admin refund preview**: `GET admins/orders/{order_code}/refund/preview/` → same response as the organizer refund preview

**Categories**: `GET admins/categories/`, `POST admins/categories/`, `PATCH admins/categories/{id}/`, `DELETE admins/categories/{id}/`

```json
{ "id": "…", "name": "Music", "slug": "music", "description": "Concerts and gigs", "icon": "music", "is_active": true, "event_count": 42 }
```

## 3. Existing APIs: response must include

| API | Add to the response |
|---|---|
| `POST attendee/orders/{order_code}/pay/` | One key name `"provider_key"`, and `"amount"` documented as rupees (`"1020.00"`) |
| `GET attendee/orders/{order_code}/` | `"expires_at"`, `"ticket_amount"`, `"convenience_fee"`, `"tax_amount"`, `"promo_discount"`, `"payment_method"` |
| `GET attendee/orders/{order_code}/refund/status/` | `"refund_method"`, `"refund_reference"` |
| `GET accounts/me/` | `"is_active"` |
| `GET organizers/me/` | `"created_at"`, `"kyc_status"`, masked `"payout_account.account_number": "••••••7890"` |
| `GET organizers/me/docs/view/` | `"file_name"`, `"status": "pending\|approved\|rejected"`, `"rejection_reason"` |
| `GET organizers/me/events/` | `"total_tickets_sold"`, `"tags": ["…"]` |
| `GET organizers/me/events/{event_id}/` | `"gross_revenue"`, `"net_revenue"` |
| `GET organizers/me/events/{event_id}/reviews/` | `"avg_rating"`, `"count"`, `"results": [{ "reviewer_name", "rating", "title", "body", "created_at" }]` |
| `GET organizers/me/events/{event_id}/sales-trend/` | `[{ "date", "tickets_sold", "revenue", "net_revenue" }]` |
| `GET organizers/me/events/{event_id}/scanners/` | `"access_code"` on every row |
| `POST organizers/me/events/{event_id}/invitations/upload/` | `{ "added": 248, "skipped_invalid": 2, "duplicates": 0 }` |
| `POST organizers/me/events/{event_id}/attachments/add/` | The created rows: `[{ "id", "file", "order" }]` |
| `GET organizers/me/orders/` | `"event_id"`, `"buyer_email"` |
| `GET organizers/me/orders/{order_code}/` | Per ticket: `"status"`, `"price"` |
| `GET organizers/me/withdrawals/` | `"method"`, `"destination": "HDFC Bank ••••4521"`, `"rejection_reason"` |
| `GET ledger/organizer/balance/` | `"withdrawable_balance"`, `"total_withdrawn"`, `"min_payout"`, `"pending_settlement"`, `"next_payout_at"` |
| `POST organizers/onboard/` | New `"access"` and `"refresh"` tokens with the organizer role |
| `GET admins/users/` | `"organizer_profile": { "id", "organization_name", "is_verified", "is_published" }`, `"bookings_count"`, `"gmv"` |
| `GET admins/events/` | `"category"`, `"city"`, `"venue"`, `"capacity"`, `"image"`, `"total_tickets_sold"` |
| `GET admins/orders/` | `"quantity"` |
| `GET admins/tickets/` | `"event_title"`, `"order_code"` |
| `GET admins/withdrawals/` | `"destination"`, `"rejection_reason"` |
| `GET public/v1/events/` | `"count"` |
| `GET public/v1/reviews/` | `"created_at"` |
| Scanner errors (`scan/ticket/check-in/`) | `"code": "already_checked_in\|wrong_event\|voided"` |
| `POST scan/offline-mode/sync/` | `"status": "failed"` with `"message"` for rejected tickets |

**Response examples still missing.** These APIs work, but no example response exists in the Postman collection or the schema. Please save one real response for each in Postman:
`organizers/me/analytics/kpis/`, `organizers/me/analytics/monthly-tickets-sales/`, `organizers/me/events/{event_id}/checkin-stats/`, `organizers/me/events/{event_id}/invitations/`, `…/ticket/verify/`, `…/ticket/check-in/`, `ledger/organizer/passbook/`, `ledger/admin/entries/`, `ledger/admin/balances/`, `ledger/admin/settlement/`, `admins/users/{id}/`, `admins/events/{id}/`, `admins/orders/{code}/`, `admins/refunds/analytics/`, `scan/auth/`, `scan/me/`, `scan/offline-mode/dataset/`, `public/v1/reviews/event/{id}/kpis/`, `attendee/orders/{code}/refund/preview/`, `attendee/orders/{code}/refund/status/`, `attendee/orders/{code}/cancel/`, `attendee/orders/{code}/pay/`.

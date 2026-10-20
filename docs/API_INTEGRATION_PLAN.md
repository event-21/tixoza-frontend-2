# TixOza — API Integration Plan

Sources: `Tixoza.postman_collection.json` (Postman) + backend reply `README.md` (FE Integration Review, Oct 2026).
Goal: `src/data/*` ka mock data hata ke real backend se website chalana.

---

## 0. Kaun si APIs is website ke liye hain

Postman mein ~130 endpoints hain, lekin yeh **attendee website** hai. Sirf yeh groups use honge:

| Group | Use? | Reason |
|---|---|---|
| `accounts/*` | ✅ | Login, register, profile, password |
| `public/v1/*` | ✅ | Events, trending, detail, tickets, organizers, reviews, FAQs, support |
| `attendee/*` | ✅ | Saved, book, pay, orders, refund/cancel |
| `reviews/*` | ✅ (later) | Past event review |
| `organizers/me/*`, `events` (organizer) | ❌ | Organizer dashboard — alag app |
| `scan/*` | ❌ | Scanner app |
| `admins/*`, `ledger/*` | ❌ | Admin panel |
| `webhooks/*` | ❌ | Backend-to-backend, FE kabhi call nahi karta |

---

## Phase 1 — Foundation (sab se pehle)

| Kaam | File |
|---|---|
| Env: `NEXT_PUBLIC_API_BASE_URL` (`@t3-oss/env-nextjs` + zod, dono installed) | `src/env.ts`, `.env.local`, `.env.example` |
| Axios client: base URL, `Authorization: Bearer`, 401 → logout/refresh, DRF errors (`{field: [msg]}`, `detail`, `non_field_errors`) ko ek format mein | `src/lib/api/client.ts` |
| React Query provider (installed, abhi use nahi) | `src/components/providers/QueryProvider.tsx` → root layout |
| API types (Event card, EventDetail, Order, Ticket, Profile…) | `src/lib/api/types.ts` |
| Money: backend `"499.00"` string bhejta hai → ek `toAmount()` helper | `src/lib/api/money.ts` |
| Feature-wise API functions + query hooks | `src/lib/api/{auth,events,saved,orders}.ts` |

Rule: mock files (`src/data/*`) tab tak rahenge jab tak us page ka API live nahi hota, phir delete.

---

## Phase 2 — Auth (login required for checkout, guest checkout nahi hai)

| UI | API |
|---|---|
| `LoginModal` — Sign up | `POST accounts/register/` `{email, password, name, phone}` |
| `LoginModal` — Login | `POST accounts/token/` `{email, password}` → `access` / `refresh` |
| Navbar user menu, mobile tab | `GET accounts/me/` |
| Logout | Postman mein URL **khali** hai → backend se puchna; tab tak sirf tokens clear |
| Forgot password | `POST accounts/password-reset/` `{email}` |
| **New page** `/reset-password?uid&token` | `POST accounts/password-reset/confirm/` `{uid, token, new_password}` |
| **New page** `/verify-email?uid&token` | `POST accounts/email-verify/confirm/`, resend: `POST accounts/email-verify/resend/` |

Changes:
- `src/lib/session.ts` mock (localStorage flag) → real token store (`cookies-next` installed; cookie taaki server components bhi `is_saved` ke liye token bhej sakein).
- `useSignedIn()` ka naam/shape same rakhna → navbar/tab bar mein kam change.
- `/account`, `/tickets`, `/saved`, `/checkout*` → bina login ke LoginModal / `unauthorized()` (401 page already bana hai).

---

## Phase 3 — Events (public)

| Page / Component | API | Notes |
|---|---|---|
| Home `TrendingNearYou` | `GET public/v1/events/trending/?city=` | Top 10, `{results: []}` |
| Home `EventsYouLove`, `/events` `EventsListing` | `GET public/v1/events/` | **Cursor** pagination (`cursor`, `page_size` ≤ 100) → "Load more" / infinite scroll |
| `FilterPanel` / `filters.ts` | same list API params | `q`, `location`, `category`, `date_from`, `date_to`, `price_min`, `price_max`, `tag`, `is_featured`, `ordering` |
| Sort dropdown | `ordering=start_at` / `-start_at` / `min_price` / `-min_price` | `sort=` mat bhejna |
| `FeaturedEvents`, `FeaturedEventBanner` | list `?is_featured=true` | |
| `/events/[id]` → **`/events/[slug]`** | `GET public/v1/events/{slug}` | `timezone`, `highlights[]`, `facilities[]`, `policies[]`, `convenience_fee`, `ticket_types[]`, `organizer`, `venue.latitude/longitude` |
| `TicketPanel` | `GET public/v1/events/{slug}/tickets` | `current_availability_count` → "Selling Fast"; `max_per_order` |
| "You may also like" | `GET public/v1/events/{slug}/related/` | Max 6 |
| Detail page open | `POST public/v1/events/{slug}/track-visit/` `{visitor_id}` | `visitor_id` = localStorage UUID |

Changes:
- **URL id → slug**: `EventCard`, `FeaturedEvents`, `ConfirmationView`, `PaymentStatus` mein `event.id` → `event.slug`.
- Card price: `price` field (`null` → "Coming soon" / hide).
- Category: free text, 6 values (`music`, `sports`, `navratri`, `comedy`, `food`, `workshop`) → `CATEGORY_META` lowercase match + unknown ka fallback.
- **Online / in-person filter hide karo**: backend ne `format` parked kiya hai.
- Gates / gates-open time section: backend "won't do" → hide.
- Organizer logo nahi milega → letter avatar (already hai).
- Detail page server component mein fetch karo (SEO) + `generateMetadata`.

---

## Phase 4 — Saved events

| UI | API |
|---|---|
| `/saved` list | `GET attendee/saved/` → `{id, event: {...}, created_at, min_price}` |
| Heart on (card/detail) | `POST attendee/saved/` `{event_id: <uuid>}` |
| Heart off / `/saved` remove + Undo | `DELETE attendee/saved/{event_uuid}/` (saved-item id **nahi**) |

- Hearts ki initial state `is_saved` se (list/trending/detail sab bhejte hain, token bhejna zaroori).
- Optimistic update + React Query invalidate → `/saved` aur listing hearts sync (abhi page-local hai, HANDOFF ka open item close).
- Undo = dobara `POST`.

---

## Phase 5 — Checkout + Payment (Razorpay)

Flow:
```
TicketPanel (qty) → POST attendee/book/ → /checkout?order=TXL-…  (countdown from expires_at, ~20 min)
→ POST attendee/orders/{code}/pay/  (Idempotency-Key header)
   ├─ free order: status "paid" → seedha confirmation
   └─ paid: Razorpay checkout.js open (provider_id / provider_key, payment_id, amount)
→ success → poll GET attendee/orders/{code}/ jab tak status "paid" (webhook backend confirm karta hai)
→ /checkout/confirmation?order=TXL-…
```

| Component | Change |
|---|---|
| `CheckoutView` / `AttendeeCard` | Per-ticket attendee names **hatao** (backend "won't do"). Sirf `buyer_name` + `buyer_email` (`/me` se prefill). Phone field bhi nahi jaata. |
| `OrderSummary` | Totals `book/` response se: `ticket_amount`, `convenience_fee`, `promo_discount`, `tax_amount`, `total_amount`. Promo field rakh sakte ho, lekin discount abhi `0.00` hi aayega. |
| `src/lib/pricing.ts` | ₹60/ticket + 2% formula **delete**. Ticket select karte waqt estimate = `price × qty + convenience_fee × paid qty` (no GST). |
| `PaymentView` (`startPayment`) | Razorpay script load + `pay/` call. Error: reservation expired → wapas event page. |
| `PaymentStatus` | Processing = polling, Failed/Cancelled = Razorpay dismiss / error. |
| `ConfirmationView` | Order detail se; QR value = ticket **`uuid`** (`TIXOZA|bookingId|eventId` nahi). |
| `src/data/checkout.ts` | Delete after live. |

Rules: free + paid tickets ek order mein mix nahi; sab items ek hi event ke.

---

## Phase 6 — My Tickets + Gate pass + Cancel/Refund

| UI | API |
|---|---|
| `/tickets` tabs | `GET attendee/orders/?tab=upcoming\|past\|cancelled&page=&page_size=` (page-number pagination) |
| Card fields | `event_image`, `event_start_at`, `venue_name`, `city`, `ticket_summary`, `total_amount`, `refund_amount` |
| Order detail / gate pass | `GET attendee/orders/{code}/` → `event_details`, `items[]`, `tickets[]` (`uuid`, `price`, **`pass_status`**), `can_cancel`, `payment_breakdown` |
| Refund amount on gate pass | `GET attendee/orders/{code}/refund/preview/` → `refund_percentage`, `breakdown.total_refund_amount`, `policy_message` |
| Cancel button | `POST attendee/orders/{code}/cancel/` `{reason}` — **poora order** cancel |
| Refund tracking | `GET attendee/orders/{code}/refund/status/` |

Changes:
- Route: `/tickets/[ticketId]` (`TIX-9482-A1`) → **`/tickets/[orderCode]?ticket=<uuid>`** ya `/tickets/[orderCode]/[uuid]` (alag ticket API parked hai, order detail se hi milega).
- `GatePassView` `STATES` map ko `pass_status` (`valid`, `scanned`, `cancelled`, `refunded`, `expired`) se chalao — client-side `expiresAt()` hatao.
- Name on pass = order ka `buyer_name`.
- Cancel button sirf `can_cancel === true` pe. Tiers: >48h 100%, 36–48h 75%, 24–36h 50%, <24h nahi. Convenience fee refund nahi hota.
- `src/data/bookings.ts`, `src/data/passes.ts` → delete after live.
- `ticketPdf.ts` same rahega, sirf data source badlega.

---

## Phase 7 — Account

| `AccountView` section | API | Status |
|---|---|---|
| Profile (name, email, phone, dob, city, avatar) | `GET` / `PATCH accounts/me/` | ✅ |
| "Member since", events attended | `date_joined`, `events_attended` | ✅ |
| Password "last changed" | `password_changed_at` (`null` = Google sign-up) | ✅ |
| Change password | `POST accounts/password/change/` → **naye `access`/`refresh` save karo** | ✅ |
| Records / next pass card | `GET attendee/orders/?tab=upcoming&page_size=1` | ✅ |
| Alert toggles (notifications) | `accounts/me/notifications/` | ⏸ Parked → mock rakho / "Coming soon" |
| Device sessions | `accounts/sessions/` | ⏸ Parked → hide |
| Delete account (OTP) | `accounts/delete/*` | ⏸ Parked → hide / support link |

---

## Phase 8 — Extra pages (APIs ready, UI nahi bana)

| Page | API |
|---|---|
| **New** `/organizers/[slug]` (event detail "View organizer profile" ka link abhi 404 hai) | `GET public/v1/organizers/{slug}` → profile + events. Name se slug banana band, API ka `slug` use karo. |
| Navbar "For Organizers" (`/organizer` 404) | Organizer app ka link — decide karna hai |
| **New** `/faq` (footer link abhi 404) | `GET public/v1/faqs/` |
| Contact / support form | `POST public/v1/support/` `{name, email, subject, message}` |
| Event detail — reviews | `GET public/v1/reviews/?event_id=&ordering=-created_at`, `GET public/v1/reviews/event/{id}/kpis/` |
| Past ticket — "Rate this event" | `POST reviews/` `{order: <order uuid>, rating, title, body}`, `PATCH reviews/{id}/` |
| Home stats (WhyExperienceLive?) | `GET public/v1/stats/` |

---

## Backend ke liye open questions

1. **Base URL**: Postman variables `{{Tixello}}` / `{{Tixoza-IP}}` khali hain. Dev + prod URL? Kuch requests `/api/` khud jodti hain (refund webhooks) — matlab base `…/api/` hai?
2. **Login response**: `accounts/token/` ka exact response (`access`, `refresh`, user?) aur token lifetime.
3. **Token refresh endpoint** collection mein nahi hai (`accounts/token/refresh/`?).
4. **Logout** request ka URL khali hai — refresh token blacklist endpoint hai?
5. **Google login**: UI mein button hai, `password_changed_at` doc mein "Google sign-up" likha hai — API kaunsi hai?
6. Booking se pehle **email verify** zaroori hai?
7. Website domain ke liye **CORS** + Razorpay **test key**.
8. Public reviews, KPIs, stats, FAQs ke response examples Postman mein nahi hain.
9. `ticket_types[].id` UUID hai, aur `book/` mein wahi `ticket_type` jaata hai — confirm.

## Purane open decisions jo ab solve ho gaye

| HANDOFF item | Answer |
|---|---|
| Pricing rule | Convenience fee per paid ticket, **no GST**, server amounts use karo |
| Refund ₹2,609 vs ₹3,499 | `refund/preview/` ka amount dikhao |
| Real payment gateway | Razorpay |

---

## Suggested order

1. Phase 1 Foundation → 2. Auth → 3. Events → 4. Saved → 5. Checkout/Payment → 6. Tickets → 7. Account → 8. Extras.
Phase 1 se pehle open questions 1–4 ka answer chahiye (base URL + token flow ke bina kuch test nahi ho sakta).

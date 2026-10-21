# TixOza — Page-by-page API Plan (tested on live server)

Base URL: **`https://tixoza.com/api/`** — tested 20 Oct 2026.
Real responses saved in [`docs/api-samples/`](api-samples/) (types banane ke liye use karo).
Overall phases / reasons: [`API_INTEGRATION_PLAN.md`](API_INTEGRATION_PLAN.md).

Legend: ✅ tested (real response dekha) · 📄 sirf Postman docs se (test nahi ho saka) · ⏸ backend parked · ❌ API nahi hai

---

## A. Test results — kya mila

### A1. Public APIs (sab ✅ 200)

| API | Result |
|---|---|
| `GET health/` | `{"status":"healthy"}` |
| `GET public/v1/events/` | `{next, previous, results[]}` — sirf **2 events**, dono khatam ho chuke (30 Apr, 14 Aug 2026) phir bhi list mein aa rahe hain |
| `GET public/v1/events/trending/` | `{"results":[]}` — **khali** |
| `GET public/v1/events/{slug}/` | Full detail (neeche A4) |
| `GET public/v1/events/{slug}/tickets/` | Tier list + `current_availability_count` |
| `GET public/v1/events/{slug}/related/` | `{results[]}` card format |
| `GET public/v1/events/does-not-exist/` | **404** `{"detail":"Event not found or not published."}` |
| `GET public/v1/organizers/` | 3 organizers (`slug`, `organization_name`, `short_bio`, `city`, `is_verified`) |
| `GET public/v1/organizers/{slug}/` | Profile + `events: []` (sirf upcoming events, abhi khali) |
| `GET public/v1/faqs/` | `[]` **khali** (plain array, pagination nahi) |
| `GET public/v1/reviews/` | `{count:0, results:[]}` |
| `GET public/v1/reviews/event/{event_uuid}/kpis/` | `{average_rating, total_reviews, rating_percentages: {"5_star"…"1_star"}}` |
| `GET public/v1/stats/` | `{total_organizers:3, total_events:2, total_tickets_sold:8, total_visits:325}` |
| `GET public/v1/platform-rules/` | Organizer fee tiers — buyer site mein **use nahi** |
| `?ordering=-min_price`, `?price_max=&date_from=` | ✅ kaam karte hain |
| `?category=music` | `[]` — kyunki real events ki category **"Technology"** hai |

### A2. Auth (✅ tested)

| API | Result |
|---|---|
| `POST accounts/register/` `{email, password, name}` | **201** `{id, email, name, phone}` — **tokens nahi milte**, phone optional |
| `POST accounts/token/` (unverified user) | **401** `{"detail":"Please verify your email address before logging in."}` |
| `POST accounts/token/` (wrong password) | **401** `{"detail":"No active account found with the given credentials"}` |
| `POST accounts/token/` `{}` | **400** `{"email":["This field is required."], "password":[…]}` |
| `POST accounts/token/refresh/` `{refresh}` | ✅ endpoint **exist karta hai** (Postman mein nahi tha) — SimpleJWT |
| `POST accounts/logout/` `{refresh}` | ✅ exist karta hai (blacklist) |
| `GET accounts/google/` | **302** → Google OAuth → callback `tixoza.com/api/accounts/google/callback/` |
| Bina token: `me/`, `saved/`, `orders/`, `book/`, `reviews/` | **401** `{"detail":"Authentication credentials were not provided."}` |
| Galat token | **401** `{"code":"token_not_valid", "messages":[…]}` |

### A3. Server rules jo FE ko follow karne hain

1. **Trailing slash zaroori hai.** `events/{slug}` (bina `/`) → **301**. GET follow ho jayega, lekin POST/PATCH toot jayega. Har URL `/` se khatam karo. (Postman ke kuch URLs mein slash nahi hai.)
2. **CORS** ✅ `Access-Control-Allow-Origin: *`; `authorization`, `idempotency-key` headers allowed.
3. Error shapes (DRF): `{detail}` · `{field: [msg]}` · `{non_field_errors: [msg]}` · `{code: "token_not_valid"}` → ek `parseApiError()` helper.
4. Card `price` **number** hai (`10.0`), lekin ticket `price` aur `convenience_fee` **string** hain (`"10.00"`).
5. `image` **null** ho sakta hai → placeholder image.
6. `venue.latitude/longitude` abhi **null** → Directions link address se banao.
7. `facilities` / `highlights` mein literally `["None"]` aa raha hai → `"None"` filter karo, khali ho to section hide.
8. `category` free text (`"Technology"`) → humare 6 categories mein nahi → unknown ka fallback badge/emoji.
9. **Postman ka "Get event filter" response** (`price_min`, `cities`, `venues`, `categories`, `tags`) real server **nahi bhejta** — sirf saved example hai. Filter options static rakhne padenge (ya backend se facets API mangni hai).

### A4. Event detail — real fields

```
id, slug, title, description (plain string), tags[], price (number), is_featured, is_refundable,
start_at, end_at, timezone, currency, category, image|null, url, is_saved,
venue {city, country, venue, address, latitude|null, longitude|null},
organizer {id, slug, url, organization_name, short_bio, city, country, is_verified, published_at},
ticket_types[] {id, name, description, price "500.00", currency, quantity, is_active, sales_start, sales_end, max_per_order},
availability {by_type[] {ticket_type_id, name, total, reserved, sold, available, status:"on_sale"}, totals{…}},
attachments[] {id, file, caption, order}, facilities[], highlights[], policies[] {title, body},
convenience_fee "1.00", total_views, unique_visitors
```

### A5. Login wali APIs (verified test account se, 21 Oct 2026)

| API | Result |
|---|---|
| `POST accounts/token/` | ✅ 200 `{refresh, access}` — access claims: `token_type, exp, iat, jti, user_id, email, role` |
| Access token lifetime | ⚠️ **~315 din** (453,600 min). Refresh: 7 din |
| `POST accounts/token/refresh/` | ✅ 200 `{access, refresh}` — **refresh rotate hota hai**, purana turant blacklist (`"Token is blacklisted"`) |
| `POST accounts/logout/` `{refresh}` | ✅ 200 `{"detail":"Successfully logged out."}` — refresh blacklist |
| Logout ke baad access token | ⚠️ **ab bhi 200** — access token revoke nahi hota (lambi lifetime ke saath security risk) |
| `GET accounts/me/` | ✅ 200 — sample `api-samples/me.json` (`role` "organizer" bhi ho sakta hai) |
| `GET attendee/saved/` | ✅ 200 `[]` — **plain array, pagination nahi** |
| `GET attendee/orders/` (+ `?tab=upcoming/past/cancelled`) | ✅ 200 `{count, next, previous, results}` — test user ke 0 orders |
| `GET attendee/orders/?tab=foo` | ✅ 400 `{"tab":"Must be one of: upcoming, past, cancelled."}` |
| `GET reviews/` | ✅ 200 paginated, khali |
| Events list with token | ✅ `is_saved` aata hai |

Abhi bhi test nahi hue (data likhte hain ya test user ke paas order nahi hai): `PATCH accounts/me/`, `password/change/`, saved POST/DELETE, `book/`, `pay/`, order detail, `refund/*`, `cancel/`, review POST/PATCH.

> Unverified test user `claude-fe-test+7d74065e@example.com` (id `56619984-9b0c-4b69-ace0-2e61e27ffb8a`) ab zaroori nahi — admin se delete kar sakte ho.

---

## B. Page by page

### 1. Common — Navbar, LoginModal, Mobile bottom nav, Footer
Files: `layouts/WebsiteNavbar.tsx`, `ui/LoginModal.tsx`, `layouts/MobileBottomNav.tsx`, `ui/CitySelectModal.tsx`, `lib/session.ts`

| UI part | API | Status | Notes |
|---|---|---|---|
| Sign up form | `POST accounts/register/` | ✅ | Success par tokens nahi → "Verify your email" screen dikhao |
| Login form | `POST accounts/token/` → `{access, refresh}` | ✅ (error) / 📄 (success) | 401 "verify your email" → message + "Resend link" button |
| Resend verify link | `POST accounts/email-verify/resend/` `{email}` | 📄 | |
| "Continue with Google" | redirect `https://tixoza.com/api/accounts/google/` | ✅ redirect | ❓ Callback ke baad tokens FE tak kaise aate hain — backend se puchna |
| Forgot password | `POST accounts/password-reset/` `{email}` | 📄 | |
| Token auto-refresh | `POST accounts/token/refresh/` `{refresh}` | ✅ exists | Axios interceptor: 401 `token_not_valid` → refresh → retry |
| User menu (name, avatar) | `GET accounts/me/` | 📄 | `session.ts` mock replace |
| Logout | `POST accounts/logout/` `{refresh}` | ✅ exists | phir tokens clear |
| City select | ❌ | | Cities list API nahi → static list; selected city trending/list ko `?city=` / `?location=` ke roop mein bhejo |
| Footer FAQs link | → page 12 | | |

### 2. Home `/`
Files: `components/home/*`, mock `data/events.ts`

| Section | API | Status | Notes |
|---|---|---|---|
| `HeroSection` carousel | `GET public/v1/events/?is_featured=true&page_size=5` | ✅ | Abhi koi featured nahi → fallback: normal list |
| `ExploreByMood` pills | Link to `/events?…` | — | Tonight/Weekend → `date_from`/`date_to`; Music/Sports/Comedy → `category=` (category text match karna hoga) |
| `EventsYouLove` | `GET public/v1/events/?ordering=start_at&date_from=<today>&page_size=8` | ✅ | `date_from` bhejna zaroori, warna khatam events bhi aate hain |
| `TrendingNearYou` | `GET public/v1/events/trending/?city=<city>` | ✅ (khali) | Khali ho to section hide ya list se fallback |
| `FeaturedEventBanner` | featured list ka pehla event | ✅ | |
| `WhyExperienceLive` | `GET public/v1/stats/` (optional) | ✅ | Numbers abhi bahut chhote hain (2 events) — dikhana hai ya nahi, decide |
| Card heart | `POST`/`DELETE attendee/saved/` | 📄 | Initial `is_saved` card se (token bhejna) |

### 3. Events listing `/events`
Files: `components/events/*` (`EventsHero`, `FeaturedEvents`, `FilterPanel`, `InlineCalendar`, `EventsListing`, `EventCard`, `filters.ts`)

| UI part | API param | Status |
|---|---|---|
| Search box | `q` | 📄 |
| Location (Ahmedabad / Nearby) | `location=<city>` | ✅ param exists |
| Online / In-person | ❌ `format` parked | → **hide** |
| Category chips | `category=` (case-insensitive) | ✅ |
| Date (Today / Weekend / calendar) | `date_from`, `date_to` | ✅ |
| Price slider | `price_min`, `price_max` | ✅ |
| Sort | `ordering=start_at` · `-start_at` · `min_price` · `-min_price` | ✅ |
| `FeaturedEvents` | `is_featured=true` | ✅ |
| Pagination | `next` cursor URL → "Load more" / infinite scroll (`page_size` ≤ 100) | ✅ (`next:null` abhi) |
| Filter state | URL query string mein rakho (share/back button) | |

`EventCard` mapping: `title`, `image ?? placeholder`, `start_at` (IST format), `venue.venue + venue.city`, `price` → "₹X onwards" (`null` → "Coming soon"), `category` → badge, `href = /events/${slug}`.

### 4. Event detail `/events/[id]` → **`/events/[slug]`**
Files: `components/event-detail/*`, mock `data/eventDetails.ts`

| UI part | API field | Status | Notes |
|---|---|---|---|
| Page data | `GET public/v1/events/{slug}/` (server component, `generateMetadata`) | ✅ | 404 → `notFound()` |
| Hero image | `image` + `attachments[].file` (gallery) | ✅ | |
| Hero tags (`live/feature/partner`) | ❌ | | Hata do ya `category` + `is_featured` + `tags[0]` se banao |
| Title, date/time | `title`, `start_at`, `end_at`, `timezone` | ✅ | |
| Schedule note / gates note | ❌ won't do | | Hide |
| Venue name, address | `venue.venue`, `venue.address`, `venue.city` | ✅ | `spot`, `spotNote`, `venue.tags`, `subArea`, `gates` ❌ → hide |
| Directions / map | `latitude/longitude` | ✅ (null) | Null → Google Maps search by address |
| About | `description` | ✅ | String → paragraphs `\n` par split |
| Highlights | `highlights[]` (strings) | ✅ | UI mein icon+title+subtitle hai → sirf title + default icon; `"None"` skip |
| Facilities | `facilities[]` | ✅ | `"None"` skip |
| Policies | `policies[] {title, body}` | ✅ (khali) | Khali → section hide; `is_refundable` se ek default refund line |
| Organizer card | `organizer.organization_name`, `short_bio`, `is_verified`, `slug` | ✅ | Initial = name ka pehla letter; link `/organizers/${organizer.slug}` |
| `TicketPanel` tiers | `ticket_types[]` + `availability.by_type[]` | ✅ | `tier.area`, `perks`, `passNote` ❌ → hide |
| Remaining / Selling fast | `available`, `total` (ya `tickets/` ka `current_availability_count`) | ✅ | e.g. available/total < 20% → "Selling fast" |
| Sales closed / not started | `sales_start`, `sales_end`, `is_active`, `availability.status` | ✅ | Button disable + label |
| Qty max | `max_per_order` | ✅ | |
| Price estimate | `price × qty` + `convenience_fee × paid qty` | ✅ | **No GST**; `lib/pricing.ts` formula hatao |
| Free + paid mix | — | | Ek order mein allowed nahi → UI mein rok do |
| Add to calendar | `start_at`, `end_at`, venue | ✅ | `lib/eventLinks.ts` same |
| Save heart | `is_saved` + saved API | 📄 | |
| Reviews / rating | `GET public/v1/reviews/?event_id=<uuid>` + `reviews/event/{uuid}/kpis/` | ✅ | Abhi 0 reviews → section hide jab `total_reviews = 0` |
| "You may also like" | `GET public/v1/events/{slug}/related/` | ✅ | |
| View count | `POST public/v1/events/{slug}/track-visit/` `{visitor_id}` | 📄 | Live par test nahi kiya (data likhta hai); `visitor_id` = localStorage UUID |
| Book Now | login check → `POST attendee/book/` → `/checkout?order=<order_code>` | 📄 | |

### 5. Checkout `/checkout`
Files: `components/checkout/*`, mock `data/checkout.ts`

| UI part | API | Status | Notes |
|---|---|---|---|
| Page guard | login required | | Guest checkout nahi |
| Order create | `POST attendee/book/` `{buyer_email, buyer_name, items[{ticket_type, quantity}], promo_code?}` | 📄 | Event page se call, ya checkout par "Continue" se |
| Order load (refresh pe) | `GET attendee/orders/{code}/` | 📄 | ❓ reserved order ke detail mein `expires_at` aata hai ya nahi — confirm |
| Countdown | `expires_at` (~20 min) | 📄 | Khatam → "Reservation expired" + wapas event |
| `AttendeeCard` | sirf **buyer** name + email (`/me` se prefill) | | Per-ticket names aur phone **hatao** (backend won't do) |
| `OrderSummary` | `ticket_amount`, `convenience_fee`, `promo_discount` ("0.00"), `tax_amount` ("0.00"), `total_amount`, `items[]` | 📄 | Server amounts hi dikhao |
| Promo field | `promo_code` bhejo | 📄 | Discount abhi 0 → "Promo codes coming soon" ya hide |
| `CheckoutSteps` | — | | Same |

### 6. Payment `/checkout/payment`
Files: `components/checkout/payment/*`

| UI part | API | Status | Notes |
|---|---|---|---|
| Pay button (`startPayment`) | `POST attendee/orders/{code}/pay/` `{return_url}` + header `Idempotency-Key` | 📄 | 201 → `provider_id`; 200 repeat → `provider_key` (dono handle karo) |
| Razorpay popup | `checkout.razorpay.com/v1/checkout.js` with key, `payment_id` (order id), `amount`, `currency` | | `PaymentMethods` ka selection Razorpay `method` prefill ban sakta hai |
| Free order | 200 `{status:"paid", redirect_url}` | 📄 | Seedha confirmation |
| Processing | poll `GET attendee/orders/{code}/` har 2–3 sec jab tak `status = paid` | 📄 | Webhook se confirm hota hai (signature verify API parked) |
| Failed / Cancelled | Razorpay `payment.failed` / modal dismiss; 400 "reservation expired" | | `PaymentStatus` panels same |

### 7. Confirmation `/checkout/confirmation?order=<code>`
Files: `checkout/confirmation/ConfirmationView.tsx`

| UI part | API field | Status |
|---|---|---|
| Event info | order detail `event_details {title, slug, image, start_at, end_at, venue{…}}` | 📄 |
| Tickets + QR | `tickets[]` — QR value = **`uuid`** | 📄 |
| Amounts | `total_amount`, `payment_breakdown` | 📄 |
| Share link | `/events/${event_details.slug}` | |

### 8. My Tickets `/tickets`
Files: `tickets/TicketsView.tsx`, mock `data/bookings.ts`

| UI part | API | Status | Notes |
|---|---|---|---|
| Tabs | `GET attendee/orders/?tab=upcoming\|past\|cancelled&page=&page_size=` | 📄 | Page-number pagination (`count/next/previous`) |
| Card | `event_title`, `event_image`, `event_start_at`, `venue_name`, `city`, `ticket_summary`, `total_amount`, `order_code` | 📄 | |
| Cancelled tab refund | `refund_amount` | 📄 | |
| Card link | `/tickets/${order_code}` | | |
| PDF download | order detail se data → `lib/ticketPdf.ts` | | |

### 9. Gate pass `/tickets/[ticketId]` → **`/tickets/[orderCode]?ticket=<uuid>`**
Files: `tickets/GatePassView.tsx`, mock `data/passes.ts`

| UI part | API | Status | Notes |
|---|---|---|---|
| Data | `GET attendee/orders/{code}/` → `tickets[]`, `event_details`, `buyer_name`, `can_cancel` | 📄 | Alag ticket API parked |
| State | ticket `pass_status`: `valid`/`scanned`/`cancelled`/`refunded`/`expired` | 📄 | `STATES` map same naam → seedha use; client `expiresAt()` hatao |
| Name on pass | `buyer_name` | 📄 | |
| Tier + price | ticket `price` + `items[].name` | 📄 | `passNote`, `isVip` ❌ → name se derive / hide |
| QR | ticket `uuid` | 📄 | |
| Refund amount | `GET attendee/orders/{code}/refund/preview/` → `refund_percentage`, `breakdown.total_refund_amount`, `policy_message` | 📄 | ₹2,609 client calc hatao |
| Cancel button | sirf `can_cancel`; `POST attendee/orders/{code}/cancel/` `{reason}` | 📄 | **Poora order** cancel, confirm dialog mein yeh likho |
| Refund tracking | `GET attendee/orders/{code}/refund/status/` | 📄 | |
| Transfer ticket | ⏸ parked | | Hide |
| Add to Memory | ❌ | | Mock rahega |
| Rate event (past) | `POST reviews/` `{order: <order uuid>, rating, title, body}` | 📄 | One review per order |

### 10. Account `/account`
Files: `account/AccountView.tsx`, `account/AccountDialogs.tsx`, mock `data/account.ts`

| Section | API | Status | Notes |
|---|---|---|---|
| Profile card | `GET accounts/me/` — `name, email, phone, dob, avatar, city, date_joined, events_attended` | 📄 | |
| Edit profile | `PATCH accounts/me/` | 📄 | 400 "Email/Phone already in use" |
| Identity (verified badges) | `is_email_verified`, `is_phone_verified` | 📄 | |
| Records + next pass | `GET attendee/orders/?tab=upcoming&page_size=1` + saved count | 📄 | |
| Password | `POST accounts/password/change/` → **naye tokens save** | 📄 | "Last changed" = `password_changed_at` (null → Google user) |
| Alert toggles | ⏸ | | Mock / "Coming soon" |
| Device sessions | ⏸ | | Hide |
| Delete account (OTP) | ⏸ | | Hide ya support form |
| Logout | `POST accounts/logout/` | ✅ exists | |

### 11. Saved `/saved`
Files: `saved/SavedEventsView.tsx`, mock `data/saved.ts`

| UI part | API | Status | Notes |
|---|---|---|---|
| List | `GET attendee/saved/` → `{id, event{…}, created_at, min_price}` | 📄 | Pagination hai ya nahi — confirm |
| Card | `event.title, image, start_at, venue, city, category, slug` + `min_price` | 📄 | |
| Filter chips (All / month / Music & Festivals) | client-side on `event.start_at`, `event.category` | | |
| Sort | client-side | | |
| Remove + Undo | `DELETE attendee/saved/{event_uuid}/` → Undo = `POST {event_id}` | 📄 | Path mein **event uuid**, saved id nahi |

### 12. Naye pages (abhi 404)

| Page | API | Status |
|---|---|---|
| `/organizers/[slug]` | `GET public/v1/organizers/{slug}/` → profile + `events[]` | ✅ |
| `/faq` | `GET public/v1/faqs/` (plain array) | ✅ (khali) — backend mein FAQs daalne padenge |
| Support / Contact form | `POST public/v1/support/` `{name, email, subject, message}` | 📄 (live par test nahi kiya, ticket banta) |
| `/reset-password?uid&token` | `POST accounts/password-reset/confirm/` | 📄 |
| `/verify-email?uid&token` | `POST accounts/email-verify/confirm/` | 📄 |
| Google callback page | ❓ backend flow pe depend | |
| Navbar "For Organizers" (`/organizer`) | Organizer app ka link | decide |

---

## C. Backend se puchna (testing ke baad updated)

1. ✅ ~~Base URL~~ → `https://tixoza.com/api/`. **Staging/dev server hai?** Abhi saari testing production par ho rahi hai.
2. Test user ko **email-verified** mark karo (ya verified test login do) taaki login wali APIs test ho sakein.
3. Verification / reset email ka link FE ke kis URL par aata hai (`/verify-email?uid=&token=`)?
4. Google login: callback ke baad tokens FE ko kaise milte hain (redirect URL + query/cookie)?
5. Access / refresh token lifetime kitni hai?
6. Events list mein **khatam ho chuke events** bhi aa rahe hain — default mein upcoming hi aane chahiye?
7. Filter facets API (cities, categories, price range) — Postman example mein dikhta hai, server nahi bhejta.
8. Categories: real data mein "Technology" hai; humare 6 values se match nahi → backend choices enforce karega?
9. Reserved order ke detail (`GET orders/{code}/`) mein `expires_at` aata hai?
10. Test data: upcoming events, featured events, FAQs daalo — abhi 2 purane events hain, trending/FAQs khali.
11. Razorpay **test mode** key (production server pe real payment nahi karna).

---

## D. Order of work

1. **Foundation**: `src/lib/api/client.ts` (base URL, trailing slash, Bearer, refresh interceptor, `parseApiError`), types from `docs/api-samples/`, React Query provider.
2. **Public pages** (abhi se ho sakte hain, APIs tested): Home → `/events` → `/events/[slug]` → `/organizers/[slug]` → `/faq`.
3. **Auth** (register/login UI + verify-email flow) — verified test user milte hi.
4. Saved → Checkout/Payment → Tickets/Gate pass → Account.
5. Mock files (`src/data/*`) har page live hone ke baad delete.

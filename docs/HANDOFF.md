# TixOza UI — Session Handoff

Paste this file (or say "read docs/HANDOFF.md") at the start of a new session to continue UI work without re-explaining.

## How the user works

- Speaks Hinglish; reply in Hinglish, short and clear.
- Sends a **Figma screenshot** (Figma MCP is blocked: View seat on Starter plan) and says "same as Figma".
  Comparison requests look like: "image 1 = Figma, image 2 = what you made, make it same".
- Wants **pixel-close** results on desktop **and** an app-like mobile experience.
- Uses the existing layout (`src/app/(website)/layout.tsx`: navbar + footer + mobile bottom nav) for every page.

## Workflow that works (keep doing this)

1. Check the image width. A 1440px-wide image is 1:1; otherwise scale = 1440 / imageWidth.
2. Crop or zoom sections with **sharp** (installed) via `node -e` to read details; sample colours with sharp raw pixels.
3. Reuse existing components/data; build the page.
4. Run `npx tsc --noEmit -p .` and `npx eslint <files>`.
5. Open the page in the browser pane at 1440×900, inject `*{transition:none!important;animation:none!important}`
   (the pane does not advance CSS animations/transitions), measure element positions with JS,
   compare to the design numbers, fix, re-measure until within ~0–5px.
6. Check mobile (375) and tablet (768): `scrollWidth === innerWidth`, no wrapping buttons.
7. Test interactions with JS (state switches, forms, PDF downloads intercepted via `URL.createObjectURL`).
8. Summarise in Hinglish with a design-vs-built table and any deliberate differences.

Gotchas:
- **Never** write JSX/TS containing backticks or `${}` through a bash `node -e "..."` string — the shell eats them. Use the Edit/Write tools.
- Card borders add 1px each side: when matching heights, use `py-[22px]` instead of `p-6` etc.
- `inline-flex` pills inside block flow add line-box height; use `flex w-fit` when measuring tight.
- Server → client props must be plain data (no functions). Promo codes are passed as strings and resolved client-side.
- Footer sits at viewport bottom on short pages (`min-h-screen` layout) — expected, not a bug.

## Design tokens (src/app/globals.css `@theme`)

- `brand-accent` #C73F50 (crimson), `brand-deep` #421824 (wine), `brand-pink` #FFEAF0 (navbar/footer bg).
- Pink surfaces in designs: `#FDE8EE` / `#FFEBF1`; grey text `#6C6C6C`.
- Primary gradient buttons: `bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)]` (variants #5a1a2b / #6b0f2a start).
- shadcn semantic tokens (popover, input, ring, accent, muted-foreground, destructive) are mapped to the brand.
- Font: Roboto. Container: `max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px]`.

## Dark mode

- `next-themes` (`components/providers/ThemeProvider.tsx`) puts `class="dark"` on `<html>`; default follows the device, choice saved in localStorage `theme`.
- No toggle in any header (user asked). Light / Dark / System lives in an "Appearance" card (`components/ui/AppearanceSettings.tsx`) on
  attendee `/account/settings`, organizer Profile & Settings → Settings tab, and admin My Profile. Signed-out visitors follow their device.
- `globals.css` flips every colour token under `.dark` (OKLCH lightness flip, hue kept), including Tailwind's own palette (slate-*, rose-*...),
  so ordinary classes need no `dark:` variants. Screen only: print stays light.
- Writing new UI: use `bg-surface` (not `bg-white`), `text-foreground` (not `text-black`), and theme tokens instead of `bg-[#hex]`.
  Every old `[#hex]` colour is now a `hex-xxxxxx` token (`text-hex-6c6c6c`...) with a dark partner. `text-white` stays white.
- A colour that must NOT flip (dark pill under white text, light text on a photo) gets a pin next to it: `bg-slate-900 dark:bg-[#0f172b]`.
- Logo: `public/logo-dark.svg` (light letters) is shown with `hidden dark:inline` beside `/logo.svg` (`dark:hidden`).

## Pages built (all verified desktop/tablet/mobile)

| Route | Main files |
|---|---|
| `/` home | `src/components/home/*` (navbar active underline, hero, mood pills, Event You'll Love, featured banner using `public/home/Intersect.png`, footer) |
| `/events` | `src/components/events/*` (EventsHero, FeaturedEvents, FilterPanel, EventsListing, EventCard shared with home, filters.ts) |
| `/events/[id]` | `src/components/event-detail/*` (EventDetailView, TicketPanel, EventSections, AddToCalendarMenu) |
| `/checkout` | `src/components/checkout/*` (CheckoutView, AttendeeCard w/ validation, OrderSummary w/ promo, CheckoutSteps) |
| `/checkout/payment` | `src/components/checkout/payment/*` (methods, summary, Processing/Failed/Cancelled panels, dev-only preview tabs) |
| `/checkout/confirmation` | `src/components/checkout/confirmation/ConfirmationView.tsx` (real QR via react-qr-code) |
| `/tickets` | `src/components/tickets/TicketsView.tsx` (Upcoming/Past/Cancelled tabs, PDF download) |
| `/tickets/[ticketId]` e.g. `TIX-9482-A1` | `src/components/tickets/GatePassView.tsx` (states: Valid, Already Scanned, Cancelled, Refunded, Expired — all from Figma; config-driven `STATES` map; expiry = event `endsAt` + 2.5h via `expiresAt()` in passes.ts; Expired has Download Receipt PDF + Add to Memory (mock)) |
| `/account` | `src/components/account/AccountView.tsx` + `AccountDialogs.tsx` (profile, menu w/ scroll-spy, identity, records + next pass, alert toggles, password, device sessions, delete w/ OTP mock); data `src/data/account.ts` |
| `/saved` | `src/components/saved/SavedEventsView.tsx` (wishlist: filter chips All/October 2026/Music & Festivals, sort dropdown, heart removes with Undo, empty state); data `src/data/saved.ts`. Linked from navbar user menu, account Records card, mobile Saved tab |

Navbar user dropdown (Figma "User Account with menu") is `UserMenu` at the bottom of `layouts/WebsiteNavbar.tsx`.
Mock sign-in state shared by navbar + mobile tab bar: `src/lib/session.ts` (`useSignedIn`, `setSignedIn`, localStorage);
visiting `/account` signs in, Logout signs out (and leaves `/account`). Mobile "Profile" tab → `/account`.

Status pages: shared `ui/StatusScreen.tsx` (ticket-stub graphic, codes 401/404/500). `app/not-found.tsx` (unmatched URLs +
`notFound()`), `app/unauthorized.tsx` (needs `experimental.authInterrupts` in next.config.ts, call `unauthorized()`),
`app/(website)/error.tsx` + `app/global-error.tsx` (500, Try Again = `unstable_retry`). Root-level pages wrap themselves in
`layouts/SiteChrome.tsx` (navbar/footer/tab bar, also used by the (website) layout). Dev-only preview: `/status/401|404|500`.

Shared pieces: `ui/BottomSheet.tsx` (mobile sheets), `ui/select.tsx` (shadcn base-ui Select), `ui/RefundIcon.tsx`,
`ui/dialog.tsx`, `ui/input.tsx`, `ui/dropdown-menu.tsx`, `LoginModal`, `lib/pricing.ts`, `lib/eventLinks.ts`
(Google Calendar / .ics / directions), `lib/ticketPdf.ts` (ticket PDF with vector QR + void stamp, credit note PDF).

Mobile patterns: bottom tab bar hidden on `/events/[id]` and `/checkout*` (except confirmation) where a fixed
action bar is shown; filters/ticket selection open in `BottomSheet`; navbar/footer/bottom nav are `print:hidden`.

## Data (mock, until APIs exist)

- `src/data/events.ts` — 248 Ahmedabad events + nearby/online; IST-pinned date formatters.
- `src/data/eventDetails.ts` — detail records (Suvarn Navratri, Ahmedabad Indie Nights = demo checkout event,
  Sufi Fest, Zakir Khan Laughter Tour, Ghazal Night, Sunburn Garrix) + generated detail for listing events.
- `src/data/checkout.ts` — `CURRENT_USER` (Yash Patel), `buildOrder()` (demo order TX-9482-AHM = 2× VIP + 1× Early Bird, promo INDIE2026).
- `src/data/bookings.ts` — My Tickets: upcoming TX-8821, TX-6419; past TX-2147, TX-1093, TX-5102; cancelled TX-3194.
- `src/data/passes.ts` — `getPass("TIX-xxxx-An")`, `refundFor(pass)`.

## Open decisions for the user

1. **Pricing rule**: designs conflict (detail page showed 18% GST; checkout showed ₹60/ticket fee + ~2% tax).
   `src/lib/pricing.ts` uses the checkout formula everywhere so totals match. Confirm real fee/GST.
2. Refund amount on gate pass is computed (₹2,609 for VIP) — design showed ₹3,499 (no matching formula).
3. Currency icon: Refund icon uses `$` like Figma, app prices are ₹ — switch to rupee?
4. Payment page "Payment" button still has a drop shadow (confirmation's was removed on request).
5. Placeholder images are Unsplash; real Figma assets can be dropped into `public/`.

## Not built yet / backend needed

- Organizer profile `/organizers/[slug]`, wallet passes, real transfer, real payment gateway (Razorpay hook point:
  `startPayment` in PaymentView), booking persistence (checkout bookings don't appear in My Tickets),
  real auth (session.ts is a mock), saved-events persistence (unsaving on /saved is page-local; listing hearts are not connected to the wishlist),
  orders/payments page (account links go to /tickets), real OTP/password/session-revoke APIs.
- "Add to Memory" on expired passes only shows a message — no Memories feature/page exists yet.

## Dependencies / security

- `npm audit` = 0 (Oct 2026). next + eslint-config-next pinned to 16.3.8. Removed unused `xlsx` (no npm fix; if Excel export is
  needed use SheetJS CDN build `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`) and `shadcn` (CLI only: run `npx shadcn@latest add ...`).
- `package.json` `overrides` swaps `fast-glob` → `tinyglobby` inside `@next/eslint-plugin-next` (braces has no patched release).

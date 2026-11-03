# Mock Mode — test data ke saath website chalana

Real backend (`tixoza.com`) par abhi sirf 2 purane events hain aur test account ke paas koi order nahi hai.
Mock mode mein website ek **nakli API** (browser/Next server ke andar) se chalti hai — saare pages ka data hota hai
aur **live server par koi request nahi jaati**.

## On / Off

`.env.local` (git mein nahi jaata):

```bash
NEXT_PUBLIC_API_BASE_URL=https://tixoza.com/api/
NEXT_PUBLIC_API_MOCK=1   # 1 = mock data, 0 = real backend
```

Flag badalne ke baad dev server **restart** karo (`npm run dev`). Mock on hone par neeche-left mein peela
**"Mock data"** badge dikhta hai.

## Login

| Email | Password | Kya hota hai |
|---|---|---|
| `test@tixoza.dev` | `Test@1234` | Login (Riya Shah) |
| `organizer@tixoza.dev` | `Test@1234` | Organizer login (Karan Mehta) → seedha `/organizer/dashboard` |
| `unverified@tixoza.dev` | kuch bhi | "Please verify your email" + Resend link |
| koi aur | — | "No active account found…" |

Signup, forgot password, resend verification — sab success dikhate hain (koi email nahi jaata).
`/verify-email?uid=x&token=mock` aur `/reset-password?uid=x&token=mock` success; koi aur token = error.

## Data

**11 events** (dates aaj se relative, isliye hamesha upcoming rehte hain):

| Event | Kya test hota hai |
|---|---|
| Sunburn Arena (Ahmedabad, featured) | Early Bird **sold out**, "Selling Fast", VIP max 4/order |
| Zakir Khan Live (featured) | Lagbhag full, 2 tiers |
| Navratri Garba Mahotsav (featured) | Non-refundable |
| Indie Acoustic Nights | **Surat** city filter |
| UI/UX Design Workshop | Workshop category |
| Startup Growth Masterclass | **Free** ticket (no fee) |
| Gourmet Food Festival | "Tasting Pass" — **sales not started** |
| GT vs RR Cricket (featured) | Sports, map coordinates |
| Mumbai Jazz Evening | **Mumbai**, `Indie Collective` (unverified organizer) |
| Open Mic Comedy Night | Aaj raat, **poora sold out** |
| Heritage Half Marathon | **Khatam ho chuka** event |

**User (Riya Shah):** 2 saved events (Navratri, Mumbai Jazz), 4 orders:

| Order | Tab | Gate pass |
|---|---|---|
| `TXL-MOCK-1001` Sunburn, 3 tickets | Upcoming | Valid, cancel allowed, refund preview |
| `TXL-MOCK-1002` Zakir Khan, 2 tickets | Upcoming | Valid (`?ticket=2` = doosra pass) |
| `TXL-MOCK-0901` Marathon | Past | Scanned |
| `TXL-MOCK-0950` Cricket | Cancelled | Refunded (₹3,000) |

Gate pass: `/tickets/TXL-MOCK-1001`, `/tickets/TXL-MOCK-1002?ticket=2`, …

Ek ticket ka gate pass uske **uuid** se (`GET attendee/tickets/{uuid}/`):
`/tickets/10010001-0000-4000-8000-000000000001` (Sunburn, valid), `/tickets/09500001-0000-4000-8000-000000000001` (Cricket, refunded).
Galat uuid = 404 page.

**Signed-in devices** (`GET` / `DELETE accounts/sessions/`): Account → Security & Login mein yeh device + 2 aur
(Safari on iPhone, Chrome on Windows) dikhte hain. "Revoke Session" ek device, "Log Out All Other Sessions" baaki sab
sign out karta hai. Password change / reset sab devices sign out karta hai; kisi sign-out device ki har call
`401 session_revoked` deti hai aur app login par bhej deti hai. Mock on karne se pehle ka login list mein nahi aata —
ek baar logout karke login karo.

## Kya kaam karta hai

- Events list: search, city, category, date, price, sort, **pagination** (9 per page → scroll par baaki)
- Heart save/unsave, `/saved` remove + undo
- Profile edit, password change (naya password se hi agla login)
- Token refresh / logout
- Mock changes (saved, profile, password) browser mein yaad rehte hain; badge ka **Reset** sab wapas pehle jaisa karke logout karta hai.

## Kya nahi

- **Booking / payment** (`book/`, `pay/`) — "Booking isn't available in mock mode yet" (checkout abhi API se juda nahi hai).
- Server-rendered lists (home, events) mein `is_saved` hamesha false hota hai — hearts browser mein saved list se sahi dikhte hain.

Code: `src/lib/api/mock/data.ts` (dataset), `src/lib/api/mock/handler.ts` (routes), switch `src/lib/api/client.ts`.

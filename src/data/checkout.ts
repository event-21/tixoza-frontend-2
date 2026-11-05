import type { EventCategory } from "./events";
import { DEMO_CHECKOUT_EVENT_ID, getEventDetail, type EventDetail, type TicketTier } from "./eventDetails";

export const CATEGORY_KIND: Record<EventCategory, string> = {
  music: "Concert",
  sports: "Sports",
  navratri: "Navratri",
  comedy: "Comedy",
  food: "Food Festival",
  workshop: "Workshop",
};

export const MAX_TICKETS_PER_ORDER = 10;

export interface OrderLine {
  tier: TicketTier;
  qty: number;
}

/** What the buyer picked on the event page. Not an order: nothing exists on the backend until createBooking. */
export interface CheckoutSelection {
  event: EventDetail;
  lines: OrderLine[];
}

export type PaymentMethodId = "razorpay" | "upi" | "card" | "netbanking" | "wallet";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  razorpay: "Razorpay",
  upi: "UPI",
  card: "Credit / Debit Card",
  netbanking: "Net Banking",
  wallet: "Wallet",
};

/**
 * Reads `?tier=&qty=` (from the event page) or `?items=<uuid>:2,<uuid>:1`. Tiers that aren't on sale are dropped;
 * null when nothing buyable is left, so the page can say so instead of booking something else.
 */
export function selectionFromParams(params: { tier?: string; qty?: string; items?: string }, event: EventDetail): CheckoutSelection | null {
  const requested = params.items
    ? params.items.split(",").map((pair) => {
        const [id, n] = pair.split(":");
        return { id, qty: Number(n) };
      })
    : [{ id: params.tier, qty: Number(params.qty ?? 1) }];

  let remaining = MAX_TICKETS_PER_ORDER;
  const lines: OrderLine[] = [];
  for (const { id, qty } of requested) {
    const tier = event.tiers.find((t) => t.id === id);
    if (!tier || tier.unavailableReason || remaining <= 0) continue;
    const cap = Math.min(remaining, tier.maxPerOrder ?? remaining, tier.remaining ?? remaining);
    const n = Math.min(Math.max(1, Math.floor(qty) || 1), cap);
    if (n < 1) continue;
    lines.push({ tier, qty: n });
    remaining -= n;
  }
  return lines.length ? { event, lines } : null;
}

/* ------------------------------------------------------------------ */
/* Design fixtures for src/data/passes.ts and account.ts. No checkout    */
/* screen reads these; they go when those two files do.                 */
/* ------------------------------------------------------------------ */

export const CURRENT_USER = {
  name: "Yash Patel",
  initials: "YP",
  email: "yash.patel@example.com",
  phone: "+91 98765 43210",
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the fixture callers pass {}
export function buildOrder(_fixture: object) {
  const event = getEventDetail(DEMO_CHECKOUT_EVENT_ID)!;
  const byId = (id: string) => event.tiers.find((t) => t.id === id)!;
  return {
    event,
    lines: [
      { tier: byId("vip"), qty: 2 },
      { tier: byId("early-bird"), qty: 1 },
    ] as OrderLine[],
    bookingId: "TX-9482-AHM",
    guestNames: ["Ananya Joshi", "Devang Shah"],
  };
}

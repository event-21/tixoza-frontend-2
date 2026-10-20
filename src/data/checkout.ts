import type { EventCategory } from "./events";
import {
  DEMO_CHECKOUT_EVENT_ID,
  getEventDetail,
  type EventDetail,
  type TicketTier,
} from "./eventDetails";

/** Signed-in user placeholder until auth is wired to a real session. */
export const CURRENT_USER = {
  name: "Yash Patel",
  initials: "YP",
  email: "yash.patel@example.com",
  phone: "+91 98765 43210",
};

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

export interface CheckoutOrder {
  event: EventDetail;
  lines: OrderLine[];
  bookingId: string;
  /** True when the page was opened without an order (design preview) */
  isDemo: boolean;
  /** Guest names to prefill (demo only) */
  guestNames: string[];
  initialPromo: string | null;
}

function bookingIdFor(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `TX-${String(1000 + (h % 9000))}-AHM`;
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
 * Resolves the order from the URL. Supports `?event=&tier=&qty=` (from the event page)
 * and `?event=&items=vip:2,early-bird:1` for mixed tiers. Without params, returns the
 * design preview order.
 */
/** `resolved` lets server pages pass an API event (looked up by slug); mock ids resolve here. */
export function buildOrder(
  params: { event?: string; tier?: string; qty?: string; items?: string },
  resolved?: EventDetail | null,
): CheckoutOrder | null {
  if (!params.event) {
    const event = getEventDetail(DEMO_CHECKOUT_EVENT_ID)!;
    const byId = (id: string) => event.tiers.find((t) => t.id === id)!;
    return {
      event,
      lines: [
        { tier: byId("vip"), qty: 2 },
        { tier: byId("early-bird"), qty: 1 },
      ],
      bookingId: "TX-9482-AHM",
      isDemo: true,
      guestNames: ["Ananya Joshi", "Devang Shah"],
      initialPromo: "INDIE2026",
    };
  }

  const event = resolved ?? getEventDetail(params.event);
  if (!event) return null;

  const requested = params.items
    ? params.items.split(",").map((pair) => {
        const [id, n] = pair.split(":");
        return { id, qty: Number(n) };
      })
    : [{ id: params.tier ?? event.tiers[0].id, qty: Number(params.qty ?? 1) }];

  let remaining = MAX_TICKETS_PER_ORDER;
  const lines: OrderLine[] = [];
  for (const { id, qty } of requested) {
    const tier = event.tiers.find((t) => t.id === id);
    const n = Math.min(Math.max(1, Math.floor(qty) || 1), remaining);
    if (!tier || remaining <= 0) continue;
    lines.push({ tier, qty: n });
    remaining -= n;
  }
  if (!lines.length) return null;

  return {
    event,
    lines,
    bookingId: bookingIdFor(`${event.id}|${lines.map((l) => `${l.tier.id}:${l.qty}`).join(",")}`),
    isDemo: false,
    guestNames: [],
    initialPromo: null,
  };
}

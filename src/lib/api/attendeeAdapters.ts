// Maps attendee API responses onto the shapes the account, saved and tickets screens already render.
import { format, formatDistanceStrict } from "date-fns";
import type { DeviceSession, NextPass } from "@/data/account";
import type { Booking, BookingTab } from "@/data/bookings";
import { categoryMeta, formatCardDate, formatPrice } from "@/data/events";
import { formatTime, type EventDetail } from "@/data/eventDetails";
import type { OrderLine } from "@/data/checkout";
import type { PaymentOrder } from "@/data/orders";
import type { GatePass, PassState } from "@/data/passes";
import type { SavedEvent, SavedGroup } from "@/data/saved";
import type { PriceBreakdown } from "@/lib/pricing";
import { hasEnded } from "./events";
import type { ApiBooking, ApiEventDetails, ApiOrderDetail, ApiOrderListItem, ApiSavedEvent, ApiSession, ApiTicketDetail, ApiOrderTicket, PassStatus } from "./attendee";

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1200&auto=format&fit=crop";

const money = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const joinUnique = (...parts: (string | undefined | null)[]) => [...new Set(parts.filter(Boolean))].join(", ");

/** Order lists carry only a summary of the event; screens that need an EventDetail get this shell. */
function eventShell(e: {
  slug: string;
  title: string;
  image: string | null;
  startsAt: string;
  endsAt: string;
  venue: string;
  address?: string;
  city: string;
  coords?: [number, number];
}): EventDetail {
  return {
    id: e.slug,
    title: e.title,
    category: "",
    image: e.image ?? PLACEHOLDER_IMAGE,
    heroTags: { live: "", feature: "", partner: "" },
    startsAt: e.startsAt,
    endsAt: e.endsAt,
    scheduleNote: "",
    city: e.city,
    venue: { name: e.venue || e.city, address: e.address ?? e.city, spot: e.venue, spotNote: e.city, tags: [e.city, ""], coords: e.coords },
    organizer: { name: "", initial: "", bio: "", verified: false },
    about: [],
    highlights: [],
    tiers: [],
    sellingFast: false,
    salesCloseAt: e.startsAt,
    policies: [],
  };
}

export function orderToBooking(o: ApiOrderListItem, tab: BookingTab): Booking {
  const qty = o.quantity || o.items.reduce((n, i) => n + i.quantity, 0);
  const tierName = o.items.length === 1 ? o.items[0].name : o.items.map((i) => i.name).join(" + ");
  const venueLine = joinUnique(o.venue_name, o.city);
  return {
    bookingId: o.order_code,
    orderId: o.id,
    eventId: o.event_slug,
    title: o.event_title,
    image: o.event_image ?? PLACEHOLDER_IMAGE,
    startsAt: o.event_start_at,
    venueLine,
    tierName,
    qty,
    ticketsLabel: `${qty} ${qty === 1 ? "Ticket" : "Tickets"}${o.ticket_summary ? ` (${o.ticket_summary})` : ""}`,
    total: money(o.total_amount),
    tab,
    refund: o.refund_amount != null ? money(o.refund_amount) : undefined,
    event: eventShell({
      slug: o.event_slug,
      title: o.event_title,
      image: o.event_image,
      startsAt: o.event_start_at,
      endsAt: o.event_end_at,
      venue: o.venue_name,
      city: o.city,
    }),
    passHref: `/tickets/${encodeURIComponent(o.order_code)}`,
  };
}

export function toNextPass(b: Booking | undefined): NextPass | null {
  if (!b) return null;
  return {
    bookingId: b.bookingId,
    title: b.title,
    startsAt: b.startsAt,
    venueLine: b.venueLine,
    tierName: b.tierName,
    qty: b.qty,
    passHref: b.passHref ?? "/tickets",
  };
}

const GROUP_BY_CATEGORY: Record<string, SavedGroup> = { music: "music", comedy: "comedy", navratri: "festival", food: "festival" };

export function savedToSavedEvent(item: ApiSavedEvent): SavedEvent {
  const e = item.event;
  const venueName = typeof e.venue === "string" ? e.venue : e.venue?.venue;
  const city = e.city ?? (typeof e.venue === "object" ? e.venue?.city : undefined);
  const price = item.min_price === null ? null : money(item.min_price);
  return {
    // The unsave endpoint takes the event UUID, so that is the id the view hands back.
    id: e.id,
    href: `/events/${e.slug}`,
    title: e.title,
    tag: categoryMeta(e.category).label,
    label: hasEnded(e.end_at) ? "Ended" : formatCardDate(e.start_at),
    group: GROUP_BY_CATEGORY[e.category.toLowerCase()] ?? "festival",
    startsAt: e.start_at,
    venue: joinUnique(venueName, city),
    city,
    priceLabel: price === null ? "Tickets" : "Tickets from",
    price: price ?? 0,
    image: e.image ?? PLACEHOLDER_IMAGE,
  };
}

const PASS_STATE: Record<string, PassState> = {
  valid: "valid",
  scanned: "scanned",
  refunded: "refunded",
  cancelled: "cancelled",
  expired: "expired",
};

const TAB_FOR_STATE: Record<PassState, BookingTab> = {
  valid: "upcoming",
  scanned: "past",
  expired: "past",
  cancelled: "cancelled",
  refunded: "cancelled",
};

/** Coordinates come as numbers in order detail and as strings ("19.004700") in ticket detail. */
function coordsOf(venue: ApiEventDetails["venue"]): [number, number] | undefined {
  const lat = venue.latitude === null ? NaN : Number(venue.latitude);
  const lng = venue.longitude === null ? NaN : Number(venue.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : undefined;
}

/** Shared by the order-based and ticket-based gate pass loaders. */
function buildPass(p: {
  ticket: Pick<ApiOrderTicket, "price" | "pass_status">;
  uuid: string;
  tierName: string;
  orderCode: string;
  attendee: string;
  ed: ApiEventDetails;
  qty: number;
  total: number;
  passHref: string;
  refundAmount?: number;
  /** Shown as the Ticket ID; defaults to the first 8 characters of the uuid. */
  ticketId?: string;
}): GatePass {
  const { ed, tierName, uuid } = p;
  const state = PASS_STATE[p.ticket.pass_status] ?? "valid";
  const event = eventShell({
    slug: ed.slug,
    title: ed.title,
    image: ed.image,
    startsAt: ed.start_at,
    endsAt: ed.end_at,
    venue: ed.venue.venue,
    address: ed.venue.address,
    city: joinUnique(ed.venue.city, ed.venue.country),
    coords: coordsOf(ed.venue),
  });
  const booking: Booking = {
    bookingId: p.orderCode,
    eventId: ed.slug,
    title: ed.title,
    image: ed.image ?? PLACEHOLDER_IMAGE,
    startsAt: ed.start_at,
    venueLine: joinUnique(ed.venue.venue, ed.venue.city),
    tierName,
    qty: p.qty,
    ticketsLabel: `${p.qty} ${p.qty === 1 ? "Ticket" : "Tickets"}`,
    total: p.total,
    tab: TAB_FOR_STATE[state],
    event,
    passHref: p.passHref,
    qrValue: uuid,
  };
  return {
    ticketId: p.ticketId ?? uuid.slice(0, 8).toUpperCase(),
    attendeeName: p.attendee,
    tierName,
    price: money(p.ticket.price),
    passNote: `${tierName} Entry`,
    isVip: /vip/i.test(tierName),
    booking,
    event,
    state,
    qrValue: uuid,
    refundAmount: p.refundAmount,
  };
}

/** Order statuses whose tickets the API voids and leaves out of order detail, and the pass state to show for them. */
const CLOSED_ORDER_STATE: Record<string, PassStatus> = {
  cancelled: "cancelled",
  canceled: "cancelled",
  refunded: "refunded",
};

/**
 * One gate pass per ticket in the order; `index` picks the ticket.
 * A cancelled or refunded order comes back with no tickets (they are voided), so its first pass is rebuilt from the
 * order itself in the Cancelled / Refunded state. Unpaid orders still have no pass (null).
 */
export function orderToPass(o: ApiOrderDetail, index: number, refundAmount?: number): GatePass | null {
  const ticket = o.tickets?.[index];
  if (!ticket) {
    const closed = CLOSED_ORDER_STATE[o.status?.toLowerCase()];
    const item = o.items[0];
    if (!closed || index > 0 || !item) return null;
    const qty = o.items.reduce((n, i) => n + (i.quantity || 0), 0) || 1;
    return buildPass({
      ticket: { price: item.unit_price, pass_status: closed },
      uuid: o.order_code,
      tierName: item.name || "Ticket",
      orderCode: o.order_code,
      attendee: o.buyer_name || o.buyer_email,
      ed: o.event_details,
      qty,
      total: money(o.total_amount),
      passHref: `/tickets/${encodeURIComponent(o.order_code)}`,
      refundAmount,
      ticketId: o.order_code,
    });
  }
  const item = o.items.find((i) => i.ticket_type === ticket.ticket_type);
  return buildPass({
    ticket,
    uuid: ticket.uuid ?? ticket.id ?? `${o.order_code}-${index + 1}`,
    tierName: (ticket as { ticket_name?: string }).ticket_name ?? ticket.ticket_type_name ?? ticket.name ?? item?.name ?? o.items[0]?.name ?? "Ticket",
    orderCode: o.order_code,
    attendee: o.buyer_name || o.buyer_email,
    ed: o.event_details,
    qty: o.tickets.length,
    total: money(o.total_amount),
    passHref: `/tickets/${encodeURIComponent(o.order_code)}`,
    refundAmount,
  });
}

/** Gate pass from GET attendee/tickets/{uuid}/: covers this one ticket, so the total is its own price. */
export function ticketToPass(t: ApiTicketDetail, refundAmount?: number): GatePass {
  return buildPass({
    ticket: t,
    uuid: t.uuid,
    tierName: t.ticket_name || "Ticket",
    orderCode: t.order_code,
    attendee: t.buyer_name || t.buyer_email,
    ed: t.event_details,
    qty: 1,
    total: money(t.price),
    passHref: `/tickets/${encodeURIComponent(t.uuid)}`,
    refundAmount,
  });
}

/* ------------------------------------------------------------------ */
/* Sessions                                                             */
/* ------------------------------------------------------------------ */

/** Enough of a user-agent parser for "Chrome on Windows" / "Safari on iPhone"; first match wins. */
const BROWSERS: [RegExp, string][] = [
  [/EdgA?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Version\/[\d.]+.*Safari\//, "Safari"],
];
const SYSTEMS: [RegExp, string, DeviceSession["device"]][] = [
  [/iPhone/, "iPhone", "phone"],
  [/iPad/, "iPad", "phone"],
  [/Android.*Mobile/, "Android phone", "phone"],
  [/Android/, "Android tablet", "phone"],
  [/Windows/, "Windows", "desktop"],
  [/Mac OS X|Macintosh/, "macOS", "desktop"],
  [/CrOS/, "ChromeOS", "desktop"],
  [/Linux/, "Linux", "desktop"],
];

export function describeUserAgent(ua: string): { name: string; device: DeviceSession["device"] } {
  const browser = BROWSERS.find(([re]) => re.test(ua))?.[1];
  const system = SYSTEMS.find(([re]) => re.test(ua));
  const device = system?.[2] ?? (/Mobile/.test(ua) ? "phone" : "desktop");
  if (browser && system) return { name: `${browser} on ${system[1]}`, device };
  return { name: browser ?? system?.[1] ?? "Unknown device", device };
}

export function sessionToDevice(s: ApiSession, now = Date.now()): DeviceSession {
  const { name, device } = describeUserAgent(s.user_agent ?? "");
  const lastUsed = Date.parse(s.last_used_at);
  const activity = s.is_current
    ? "Current Active Session"
    : Number.isFinite(lastUsed)
      ? now - lastUsed < 60_000
        ? "Active just now"
        : `Active ${formatDistanceStrict(lastUsed, now)} ago`
      : "Last activity unknown";
  return {
    id: s.id,
    name,
    device,
    location: s.ip_address ? `IP ${s.ip_address}` : "IP not recorded",
    activity,
    current: s.is_current,
  };
}

/** Why an unpaid order in the cancelled tab didn't go through */
const UNPAID_REASON: Record<string, string> = {
  cancelled: "Order Cancelled",
  expired: "Reservation Expired",
  failed: "Payment Failed",
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Unknown types are just humanised */
const REFUND_TYPE: Record<string, string> = {
  user_cancellation: "Cancelled by You",
  organizer_specific: "Refunded by the Organizer",
  organizer_bulk: "Event Cancelled",
  admin: "Refunded by TixOza",
};

export const refundTypeLabel = (type: string) => REFUND_TYPE[type] ?? capitalize(type.replace(/_/g, " "));

/**
 * Orders / Payments card. The list API has no payment method, invoice number or failure reason,
 * so those lines fall back to what the order itself says.
 */
export function orderToPaymentOrder(o: ApiOrderListItem): PaymentOrder {
  const qty = o.quantity || o.items.reduce((n, i) => n + i.quantity, 0);
  const refunded = o.status === "refunded" || o.refund_amount != null;
  const status = o.status === "paid" && !refunded ? "paid" : refunded ? "refunded" : "failed";
  const concluded = new Date(o.event_end_at || o.event_start_at).getTime() < Date.now();
  const tiers = o.ticket_summary || o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ");
  const itemsTotal = o.items.reduce((sum, i) => sum + money(i.unit_price) * i.quantity, 0);
  const breakdown =
    o.items.map((i) => `${formatPrice(money(i.unit_price))} × ${i.quantity} ${i.name}`).join(", ") +
    (money(o.total_amount) > itemsTotal ? " + fees & taxes" : "");

  const common = {
    orderId: o.order_code,
    status,
    createdAt: o.created_at,
    kicker: o.organizer_name || o.city,
    title: o.event_title,
    image: o.event_image ?? PLACEHOLDER_IMAGE,
    startsAt: o.event_start_at,
    venue: joinUnique(o.venue_name, o.city),
    itemsLabel: "Pass Type & Qty",
    itemsValue: `${qty} ${qty === 1 ? "Ticket" : "Tickets"}`,
    itemsNote: tiers,
    ticketHref: `/tickets/${encodeURIComponent(o.order_code)}`,
    eventHref: `/events/${o.event_slug}`,
  } satisfies Partial<PaymentOrder>;

  if (status === "refunded") {
    return {
      ...common,
      itemsLabel: "Ticket Details",
      itemsExtra: o.refund_type ? refundTypeLabel(o.refund_type) : "Refund Initiated",
      itemsExtraHighlight: true,
      paymentLabel: "Refund Status",
      paymentMethod: "To original payment method",
      paymentNote: o.refund_initiated_at ? `Initiated on ${format(new Date(o.refund_initiated_at), "dd MMM yyyy")}` : "Refund in progress",
      amount: money(o.refund_amount ?? o.total_amount),
    };
  }
  if (status === "failed") {
    return {
      ...common,
      failureReason: UNPAID_REASON[o.status] ?? capitalize(o.status),
      itemsLabel: "Requested Booking",
      itemsExtra: "Tickets Released",
      itemsExtraHighlight: true,
      paymentLabel: "Billing Impact",
      paymentMethod: "Not Booked",
      paymentNote: "No tickets were issued",
      amount: money(o.total_amount),
    };
  }
  return {
    ...common,
    itemsExtra: concluded ? "Event Concluded" : "E-Ticket QR Issued",
    paymentLabel: "Payment Info",
    paymentMethod: "Paid online (Razorpay)",
    paymentNote: breakdown,
    amount: money(o.total_amount),
  };
}

/* ------------------------------------------------------------------ */
/* Checkout, confirmation, reviews                                      */
/* ------------------------------------------------------------------ */

/** Unpaid and still waiting for payment. */
export const AWAITING_PAYMENT = ["pending", "reserved"];
/** Can't be paid any more. */
export const CLOSED_ORDER = ["cancelled", "expired", "refund_pending", "refund_failed", "refunded"];

export const orderStatus = (o: { status?: string }) => (o.status ?? "").toLowerCase();

/** The booking response's figures: a fallback for an order detail read before its payment breakdown exists. */
export type BookingAmounts = Partial<Pick<ApiBooking, "ticket_amount" | "convenience_fee" | "promo_discount" | "tax_amount" | "expires_at">>;

export interface CheckoutOrderView {
  /** Order uuid, what reviews refer to */
  id: string;
  code: string;
  status: string;
  event: EventDetail;
  lines: OrderLine[];
  price: PriceBreakdown;
  /** Issued passes; the uuid is the QR value */
  tickets: { uuid: string; name: string }[];
  buyerName: string;
  buyerEmail: string;
  expiresAt?: string;
}

/** OrderDetail fields the shared type leaves out; `payment_breakdown` is the schema's PaymentBreakdown. */
type OrderExtras = {
  event_title?: string;
  event_slug?: string;
  start_at?: string;
  end_at?: string;
  /** Set while the order is reserved, null once it is paid or closed. */
  expires_at?: string | null;
  payment_method?: string | null;
  /** Null until the order is paid. `gross_amount` is the ticket amount before fees. */
  payment_breakdown?: { gross_amount?: string; convenience_fee?: string; promo_discount?: string; tax_amount?: string } | null;
};

const firstAmount = (...values: (string | number | null | undefined)[]) => {
  const found = values.find((v) => v !== undefined && v !== null && v !== "");
  return found === undefined || found === null ? null : money(found);
};

/** Everything the payment and confirmation screens show. Amounts are the API's; nothing is priced here. */
export function orderToCheckout(o: ApiOrderDetail, booking?: BookingAmounts): CheckoutOrderView {
  const extra = o as ApiOrderDetail & OrderExtras;
  const ed = (o.event_details ?? {}) as Partial<ApiEventDetails>;
  const venue = (ed.venue ?? {}) as Partial<ApiEventDetails["venue"]>;
  const startsAt = ed.start_at ?? extra.start_at ?? "";
  const endsAt = ed.end_at ?? extra.end_at ?? startsAt;
  const event = eventShell({
    slug: ed.slug ?? extra.event_slug ?? "",
    title: ed.title ?? extra.event_title ?? "Your event",
    image: ed.image ?? null,
    startsAt,
    endsAt,
    venue: venue.venue ?? "",
    address: venue.address,
    city: joinUnique(venue.city, venue.country),
    coords: ed.venue ? coordsOf(ed.venue) : undefined,
  });
  if (startsAt) event.scheduleNote = `${formatTime(startsAt)} – ${formatTime(endsAt)} IST`;

  const items = o.items ?? [];
  const lines: OrderLine[] = items.map((i) => ({
    tier: { id: i.ticket_type || i.name, name: i.name, description: "", price: money(i.unit_price), area: i.name },
    qty: i.quantity,
  }));

  const total = money(o.total_amount);
  const breakdown = extra.payment_breakdown ?? {};
  const subtotal = firstAmount(o.ticket_amount, breakdown.gross_amount, booking?.ticket_amount) ?? items.reduce((sum, i) => sum + money(i.unit_price) * i.quantity, 0);
  const taxes = firstAmount(breakdown.tax_amount, booking?.tax_amount) ?? 0;
  const discount = firstAmount(breakdown.promo_discount, booking?.promo_discount) ?? 0;
  // total_amount = ticket_amount + convenience_fee is the backend's rule, so the remainder is the fee.
  const platformFee = firstAmount(o.convenience_fee, breakdown.convenience_fee, booking?.convenience_fee) ?? Math.max(0, total - subtotal - taxes + discount);

  return {
    id: o.id,
    code: o.order_code,
    status: orderStatus(o),
    event,
    lines,
    price: { subtotal, platformFee, taxes, discount, total },
    tickets: (o.tickets ?? []).flatMap((t) => {
      if (!t.uuid) return [];
      const item = items.find((i) => i.ticket_type === t.ticket_type);
      return [{ uuid: t.uuid, name: (t as { ticket_name?: string }).ticket_name ?? t.ticket_type_name ?? t.name ?? item?.name ?? "Ticket" }];
    }),
    buyerName: o.buyer_name,
    buyerEmail: o.buyer_email,
    expiresAt: extra.expires_at ?? booking?.expires_at,
  };
}

/** A paid order whose event is over: the point where a review makes sense. */
export function canReview(o: ApiOrderDetail, now = Date.now()) {
  const end = (o.event_details ?? ({} as Partial<ApiEventDetails>)).end_at ?? (o as ApiOrderDetail & OrderExtras).end_at;
  return orderStatus(o) === "paid" && !!end && Date.parse(end) < now;
}

export interface ReviewKpis {
  average: number;
  total: number;
  /** [stars, percent] from 5 down to 1 */
  distribution: [number, number][];
}

/** The KPI body isn't in the backend schema; these keys come from the samples behind the mock API. */
export function toReviewKpis(raw: Record<string, unknown> | undefined): ReviewKpis {
  const percentages = (raw?.rating_percentages ?? {}) as Record<string, unknown>;
  return {
    average: money(raw?.average_rating as string | number | undefined),
    total: money(raw?.total_reviews as string | number | undefined),
    distribution: [5, 4, 3, 2, 1].map((stars) => [stars, money(percentages[`${stars}_star`] as string | number | undefined)]),
  };
}

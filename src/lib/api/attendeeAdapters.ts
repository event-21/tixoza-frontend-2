// Maps attendee API responses onto the shapes the account, saved and tickets screens already render.
import { format, formatDistanceStrict } from "date-fns";
import type { DeviceSession, NextPass } from "@/data/account";
import type { Booking, BookingTab } from "@/data/bookings";
import { categoryMeta, formatCardDate, formatPrice } from "@/data/events";
import type { EventDetail } from "@/data/eventDetails";
import type { PaymentOrder } from "@/data/orders";
import type { GatePass, PassState } from "@/data/passes";
import type { SavedEvent, SavedGroup } from "@/data/saved";
import type { ApiEventDetails, ApiOrderDetail, ApiOrderListItem, ApiSavedEvent, ApiSession, ApiTicketDetail, ApiOrderTicket } from "./attendee";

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
    refund: o.refund_amount !== null ? money(o.refund_amount) : undefined,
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
    label: formatCardDate(e.start_at),
    group: GROUP_BY_CATEGORY[e.category.toLowerCase()] ?? "festival",
    startsAt: e.start_at,
    venue: joinUnique(venueName, city),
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
    ticketId: uuid.slice(0, 8).toUpperCase(),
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

/** One gate pass per ticket in the order; `index` picks the ticket. */
export function orderToPass(o: ApiOrderDetail, index: number, refundAmount?: number): GatePass | null {
  const ticket = o.tickets[index];
  if (!ticket) return null;
  const item = o.items.find((i) => i.ticket_type === ticket.ticket_type);
  return buildPass({
    ticket,
    uuid: ticket.uuid ?? ticket.id ?? `${o.order_code}-${index + 1}`,
    tierName: ticket.ticket_type_name ?? ticket.name ?? item?.name ?? o.items[0]?.name ?? "Ticket",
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

/** "user_cancel" → "Cancelled by You"; unknown types are just humanised */
const REFUND_TYPE: Record<string, string> = { user_cancel: "Cancelled by You" };

/**
 * Orders / Payments card. The list API has no payment method, invoice number or failure reason,
 * so those lines fall back to what the order itself says.
 */
export function orderToPaymentOrder(o: ApiOrderListItem): PaymentOrder {
  const qty = o.quantity || o.items.reduce((n, i) => n + i.quantity, 0);
  const refunded = o.status === "refunded" || o.refund_amount !== null;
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
      itemsExtra: o.refund_type ? (REFUND_TYPE[o.refund_type] ?? capitalize(o.refund_type.replace(/_/g, " "))) : "Refund Initiated",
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

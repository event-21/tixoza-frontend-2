// Maps attendee API responses onto the shapes the account, saved and tickets screens already render.
import type { NextPass } from "@/data/account";
import type { Booking, BookingTab } from "@/data/bookings";
import { categoryMeta, formatCardDate } from "@/data/events";
import type { EventDetail } from "@/data/eventDetails";
import type { GatePass, PassState } from "@/data/passes";
import type { SavedEvent, SavedGroup } from "@/data/saved";
import type { ApiOrderDetail, ApiOrderListItem, ApiSavedEvent } from "./attendee";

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

/** One gate pass per ticket in the order; `index` picks the ticket. */
export function orderToPass(o: ApiOrderDetail, index: number, refundAmount?: number): GatePass | null {
  const ticket = o.tickets[index];
  if (!ticket) return null;
  const ed = o.event_details;
  const state = PASS_STATE[ticket.pass_status] ?? "valid";
  const uuid = ticket.uuid ?? ticket.id ?? `${o.order_code}-${index + 1}`;
  const item = o.items.find((i) => i.ticket_type === ticket.ticket_type);
  const tierName = ticket.ticket_type_name ?? ticket.name ?? item?.name ?? o.items[0]?.name ?? "Ticket";
  const { latitude, longitude } = ed.venue;
  const event = eventShell({
    slug: ed.slug,
    title: ed.title,
    image: ed.image,
    startsAt: ed.start_at,
    endsAt: ed.end_at,
    venue: ed.venue.venue,
    address: ed.venue.address,
    city: joinUnique(ed.venue.city, ed.venue.country),
    coords: latitude !== null && longitude !== null ? [latitude, longitude] : undefined,
  });
  const qty = o.tickets.length;
  const booking: Booking = {
    bookingId: o.order_code,
    eventId: ed.slug,
    title: ed.title,
    image: ed.image ?? PLACEHOLDER_IMAGE,
    startsAt: ed.start_at,
    venueLine: joinUnique(ed.venue.venue, ed.venue.city),
    tierName,
    qty,
    ticketsLabel: `${qty} ${qty === 1 ? "Ticket" : "Tickets"}`,
    total: money(o.total_amount),
    tab: TAB_FOR_STATE[state],
    event,
    passHref: `/tickets/${encodeURIComponent(o.order_code)}`,
    qrValue: uuid,
  };
  return {
    ticketId: uuid.slice(0, 8).toUpperCase(),
    attendeeName: o.buyer_name || o.buyer_email,
    tierName,
    price: money(ticket.price),
    passNote: `${tierName} Entry`,
    isVip: /vip/i.test(tierName),
    booking,
    event,
    state,
    qrValue: uuid,
    refundAmount,
  };
}

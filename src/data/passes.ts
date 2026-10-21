// Individual gate passes: one per ticket inside a booking (TX-9482-AHM → TIX-9482-A1, A2, ...).
import { getBookings, type Booking, type BookingTab } from "./bookings";
import { CURRENT_USER, buildOrder } from "./checkout";
import type { EventDetail } from "./eventDetails";
import { PLATFORM_FEE_PER_TICKET, TAX_RATE } from "@/lib/pricing";

export type PassState = "valid" | "scanned" | "cancelled" | "refunded" | "expired";

export interface GatePass {
  ticketId: string;
  attendeeName: string;
  tierName: string;
  /** Face value of this pass's tier */
  price: number;
  /** Short entitlement line, e.g. "Tier 1 Entry • Level 2 Deck Access" */
  passNote: string;
  isVip: boolean;
  booking: Booking;
  event: EventDetail;
  /** State derived from the booking; preview controls may override it */
  state: PassState;
  /** API passes: QR content is the ticket UUID */
  qrValue?: string;
  /** API passes: refund amount from refund/preview (replaces the client estimate) */
  refundAmount?: number;
}

const digitsOf = (bookingId: string) => bookingId.replace(/\D/g, "");
export const ticketIdFor = (bookingId: string, index: number) => `TIX-${digitsOf(bookingId)}-A${index + 1}`;

const stateFor = (tab: BookingTab): PassState => (tab === "cancelled" ? "refunded" : tab === "past" ? "expired" : "valid");

/** The order placed through checkout (design preview) is not in the bookings list yet. */
export function demoCheckoutBooking(): { booking: Booking; seats: { tier: string; price: number; note?: string; vip: boolean }[]; guests: string[] } {
  const order = buildOrder({})!;
  const seats = order.lines.flatMap((l) =>
    Array.from({ length: l.qty }, () => ({ tier: l.tier.name, price: l.tier.price, note: l.tier.passNote, vip: l.tier.id === "vip" }))
  );
  const qty = seats.length;
  const event = order.event;
  const venue = event.venue.subArea ? `${event.venue.name}, ${event.venue.subArea}` : event.venue.name;
  return {
    booking: {
      bookingId: order.bookingId,
      eventId: event.id,
      title: event.title,
      image: event.image,
      startsAt: event.startsAt,
      venueLine: `${venue}, Ahmedabad`,
      tierName: seats[0].tier,
      qty,
      ticketsLabel: `${qty} Tickets`,
      total: 0,
      tab: "upcoming",
      event,
    },
    seats,
    guests: order.guestNames,
  };
}

export function getPass(ticketId: string): GatePass | null {
  const match = /^TIX-(\d{4})-A(\d{1,2})$/i.exec(ticketId);
  if (!match) return null;
  const [, digits, seatStr] = match;
  const seat = Number(seatStr) - 1;

  const demo = demoCheckoutBooking();
  if (digitsOf(demo.booking.bookingId) === digits) {
    const s = demo.seats[seat];
    if (!s) return null;
    return {
      ticketId: ticketIdFor(demo.booking.bookingId, seat),
      attendeeName: seat === 0 ? CURRENT_USER.name : demo.guests[seat - 1] ?? `Guest ${seat + 1}`,
      tierName: s.tier,
      price: s.price,
      passNote: s.note ?? "General Entry",
      isVip: s.vip,
      booking: demo.booking,
      event: demo.booking.event,
      state: "valid",
    };
  }

  const booking = getBookings().find((b) => digitsOf(b.bookingId) === digits);
  if (!booking || seat >= booking.qty) return null;
  const tier = booking.event.tiers.find((t) => t.name === booking.tierName);
  return {
    ticketId: ticketIdFor(booking.bookingId, seat),
    attendeeName: seat === 0 ? CURRENT_USER.name : `Guest ${seat + 1}`,
    tierName: booking.tierName,
    price: tier?.price ?? 0,
    passNote: tier?.passNote ?? tier?.area ?? "General Entry",
    isVip: tier?.id === "vip",
    booking,
    event: booking.event,
    state: stateFor(booking.tab),
  };
}

/** What the attendee paid for one pass: face value + per-ticket fee + tax share. */
export const paidFor = (pass: GatePass) => pass.price + PLATFORM_FEE_PER_TICKET + Math.round(pass.price * TAX_RATE);

/** Gate admission window stays open 2.5 hours past the scheduled end; the pass expires after that. */
const ADMISSION_GRACE_MS = 150 * 60_000;
export const expiresAt = (pass: GatePass) =>
  new Date(new Date(pass.event.endsAt).getTime() + ADMISSION_GRACE_MS).toISOString();

/**
 * Refund settlement details for one pass: face value + per-ticket fee + tax share,
 * returned to the card on file. Source/reference are placeholders until the payments API.
 */
export function refundFor(pass: GatePass) {
  const digits = digitsOf(pass.booking.bookingId);
  const seat = pass.ticketId.split("-A")[1] ?? "1";
  return {
    amount: pass.refundAmount ?? paidFor(pass),
    source: "HDFC Bank **** 4819",
    reference: `RF-${digits}-88${seat}`,
    txnId: `REF-${digits}-TXN`,
  };
}

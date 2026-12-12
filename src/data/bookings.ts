// Mock bookings for the signed-in attendee until the bookings API is wired in.
import { getEventDetail, type EventDetail } from "./eventDetails";

export type BookingTab = "upcoming" | "past" | "cancelled";

interface BookingRecord {
  bookingId: string;
  eventId: string;
  tierName: string;
  qty: number;
  total: number;
  /** Optional ticket label override, e.g. "VIP Sky Lounge Access" */
  ticketsNote?: string;
  /** Overrides for bookings of an earlier edition of a listed event */
  title?: string;
  startsAt?: string;
  cancelled?: { refund: number };
}

const RECORDS: BookingRecord[] = [
  { bookingId: "TX-8821-AHM", eventId: "ahmedabad-sufi-fusion-fest-2026", tierName: "Early Bird GA Pass", qty: 2, total: 2158 },
  { bookingId: "TX-6419-AHM", eventId: "zakir-khan-laughter-tour-2027", tierName: "VIP Sky Lounge", qty: 4, total: 10436, ticketsNote: "VIP Sky Lounge Access" },
  // Past: earlier editions of the same series, as in the Past Tickets design
  { bookingId: "TX-2147-AHM", eventId: "ahmedabad-sufi-fusion-fest-2026", tierName: "Early Bird GA Pass", qty: 2, total: 2158, startsAt: "2026-02-14T19:00:00+05:30" },
  { bookingId: "TX-1093-AHM", eventId: "zakir-khan-laughter-tour-2027", tierName: "VIP Sky Lounge", qty: 4, total: 10436, ticketsNote: "VIP Sky Lounge Access", startsAt: "2026-01-18T18:30:00+05:30" },
  { bookingId: "TX-5102-AHM", eventId: "gujarat-heritage-symphony-ghazal-night", tierName: "Executive Premium Seating", qty: 2, total: 3790, ticketsNote: "Executive Premium Seating" },
  { bookingId: "TX-3194-AHM", eventId: "sunburn-arena-martin-garrix-2026", tierName: "Early Bird Festival Pass", qty: 2, total: 2974, cancelled: { refund: 2974 } },
];

export interface Booking {
  bookingId: string;
  eventId: string;
  title: string;
  image: string;
  startsAt: string;
  venueLine: string;
  tierName: string;
  qty: number;
  ticketsLabel: string;
  total: number;
  tab: BookingTab;
  refund?: number;
  event: EventDetail;
  /** API orders: the order's uuid (reviews are tied to it) */
  orderId?: string;
  /** API orders: the gate pass page for this order */
  passHref?: string;
  /** API orders: QR content (first ticket UUID) */
  qrValue?: string;
}

/** Resolves bookings and buckets them by date (cancelled always wins). */
export function getBookings(now = Date.now()): Booking[] {
  return RECORDS.flatMap((r) => {
    const event = getEventDetail(r.eventId);
    if (!event) return [];
    const startsAt = r.startsAt ?? event.startsAt;
    const venue = event.venue.subArea ? `${event.venue.name}, ${event.venue.subArea}` : event.venue.name;
    // Address ends with "..., <City>, Gujarat [PIN]", so the city is the second-to-last segment.
    const parts = event.venue.address.split(",").map((s) => s.trim());
    const city = parts.length >= 2 ? parts[parts.length - 2] : "Ahmedabad";
    const tab: BookingTab = r.cancelled ? "cancelled" : new Date(startsAt).getTime() >= now ? "upcoming" : "past";
    return [
      {
        bookingId: r.bookingId,
        eventId: r.eventId,
        title: r.title ?? event.title,
        image: event.image.replace("w=1600", "w=800"),
        startsAt,
        venueLine: venue.includes(city) ? venue : `${venue}, ${city}`,
        tierName: r.tierName,
        qty: r.qty,
        ticketsLabel: `${r.qty} ${r.qty === 1 ? "Ticket" : "Tickets"} (${r.ticketsNote ?? `${r.qty}× ${r.tierName}`})`,
        total: r.total,
        tab,
        refund: r.cancelled?.refund,
        event,
      },
    ];
  });
}

/** Attendee name + passes are encoded the same way as the confirmation QR */
export const ticketQrValue = (b: Pick<Booking, "bookingId" | "eventId" | "qrValue">) =>
  b.qrValue ?? `TIXOZA|${b.bookingId}|${b.eventId}`;

// Mock profile, preferences and device sessions for the signed-in attendee until the account API exists.
import { getBookings, type Booking } from "./bookings";
import { CURRENT_USER } from "./checkout";
import { demoCheckoutBooking, ticketIdFor } from "./passes";

export const ACCOUNT = {
  ...CURRENT_USER,
  tier: "VIP Passholder",
  memberTier: "VIP Member",
  memberSince: "Oct 2024",
  city: "Ahmedabad, Gujarat",
  eventsAttended: 14,
  passwordUpdated: "3 months ago",
  /** Events hearted from listings; the saved-events page is not built yet */
  savedEventIds: ["evt-2", "evt-5", "evt-9", "evt-14"],
  paymentVerified: "Verified UPI",
};

export interface AlertPref {
  id: "reminders" | "whatsapp" | "receipts";
  title: string;
  tag?: string;
  description: string;
  enabled: boolean;
}

export const ALERT_PREFS: AlertPref[] = [
  {
    id: "reminders",
    title: "Event Reminders (24h before)",
    description: "Get notified about gate opening hours, parking instructions, prohibited items, and stage schedules.",
    enabled: true,
  },
  {
    id: "whatsapp",
    title: "WhatsApp Ticket Delivery",
    tag: "Fast Pass",
    description: "Instantly receive digital QR barcodes, Apple Wallet, and Google Wallet download links directly on WhatsApp.",
    enabled: true,
  },
  {
    id: "receipts",
    title: "Booking Receipts & GST Invoices",
    description: "Automated GST tax breakdown and order confirmations sent to your registered email immediately after booking.",
    enabled: true,
  },
];

export interface DeviceSession {
  id: string;
  name: string;
  device: "desktop" | "phone";
  location: string;
  activity: string;
  current?: boolean;
}

export const DEVICE_SESSIONS: DeviceSession[] = [
  { id: "web-mac", name: "Chrome on macOS", device: "desktop", location: "Ahmedabad, India", activity: "Current Active Session", current: true },
  { id: "ios-15pro", name: "TixOZA App on iPhone 15 Pro", device: "phone", location: "Ahmedabad, India", activity: "Active 2 hours ago" },
];

/** Upcoming bookings, including the demo order placed through checkout, soonest first. */
export function upcomingBookings(now = Date.now()): Booking[] {
  const demo = demoCheckoutBooking().booking;
  return [demo, ...getBookings(now).filter((b) => b.tab === "upcoming")]
    .filter((b) => new Date(b.startsAt).getTime() >= now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export interface NextPass {
  bookingId: string;
  title: string;
  startsAt: string;
  venueLine: string;
  tierName: string;
  qty: number;
  passHref: string;
}

export function accountSummary(now = Date.now()) {
  const upcoming = upcomingBookings(now);
  const next = upcoming[0];
  const nextPass: NextPass | null = next
    ? {
        bookingId: next.bookingId,
        title: next.title,
        startsAt: next.startsAt,
        venueLine: next.venueLine,
        tierName: next.tierName,
        qty: next.qty,
        passHref: `/tickets/${ticketIdFor(next.bookingId, 0)}`,
      }
    : null;
  return { activeTickets: upcoming.length, savedEvents: ACCOUNT.savedEventIds.length, nextPass };
}

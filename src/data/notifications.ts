// Notifications feed for the signed-in attendee. The notifications API (accounts/me/notifications/) is parked,
// so this is local data; "today" items are timed relative to now so the Today group stays filled.

export type NotificationKind = "booking" | "advisory" | "refund" | "reminder" | "invoice" | "schedule" | "security";

export interface NotificationLink {
  label: string;
  href?: string;
  /** Downloads the order's invoice instead of navigating */
  download?: boolean;
}

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  unread: boolean;
  /** Pill after the title, e.g. "Priority Notice" */
  badge?: string;
  /** Third meta item: order / venue / ref / category */
  context: string;
  /** Prints the context in bold black instead of grey */
  contextStrong?: boolean;
  link?: NotificationLink;
}

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

export const NOTIFICATIONS: AppNotification[] = [
  {
    id: "n-booking-89241",
    kind: "booking",
    title: "Booking Confirmed — Ahmedabad Indie Nights 2026",
    body: "Your order #TX-89241 for 2 tickets (Phase 2 General Admission) is confirmed. E-Tickets with entry QR codes have been issued to your account.",
    createdAt: minutesAgo(24),
    unread: true,
    context: "Order #TX-89241",
    contextStrong: true,
    link: { label: "View Ticket QR", href: "/tickets" },
  },
  {
    id: "n-advisory-navratri",
    kind: "advisory",
    title: "Venue & Entry Gate Advisory — Suvarn Navratri Premium Dome",
    badge: "Priority Notice",
    body: "Gate B Fast-Track RFID wristband distribution begins at 6:30 PM today at GMDC Ground. Please carry a valid government photo ID.",
    createdAt: minutesAgo(2 * 60),
    unread: true,
    context: "GMDC Ground, Drive-In Rd",
    contextStrong: true,
    link: { label: "Gate Guidelines", href: "/tickets" },
  },
  {
    id: "n-refund-82904",
    kind: "refund",
    title: "Refund Processed Successfully — ₹749 Reversed",
    body: "Refund for order #TX-82904 (Sundowner Electronic Beats) has been credited back to your original payment method (Paytm UPI). Ref ID: #RF-44109.",
    createdAt: minutesAgo(5 * 60),
    unread: true,
    context: "Ref #RF-44109",
    contextStrong: true,
    link: { label: "View Credit Note", href: "/account/orders" },
  },
  {
    id: "n-reminder-laughter",
    kind: "reminder",
    title: "Event Starts in 24 Hours: Laughter Therapy Live",
    body: "Reminder: Laughter Therapy Live starts tomorrow at 7:00 PM at HK Hall, Ashram Road. Auditorium doors open 45 minutes prior.",
    createdAt: minutesAgo(8 * 60),
    unread: false,
    context: "HK Hall, Ahmedabad",
  },
  {
    id: "n-invoice-89241",
    kind: "invoice",
    title: "Official GST Invoice Generated (#INV-2026-89241)",
    body: "Your Gujarat State GST compliant tax invoice for Ahmedabad Indie Nights is ready for download in your Orders & Payments history.",
    createdAt: "2026-10-12T16:20:00+05:30",
    unread: false,
    context: "Invoices",
    link: { label: "Download PDF (142 KB)", download: true },
  },
  {
    id: "n-booking-87402",
    kind: "booking",
    title: "Booking Confirmed — Suvarn Navratri VIP Dome Access",
    body: "Your order #TX-87402 for 3 VIP Entry Passes has been successfully booked via HDFC Visa (•••• 4242).",
    createdAt: "2026-10-01T11:22:00+05:30",
    unread: false,
    context: "Order #TX-87402",
    contextStrong: true,
  },
  {
    id: "n-schedule-heritage",
    kind: "schedule",
    title: "Stage Schedule Update — Ahmedabad Heritage Walk & Food Trail",
    body: "The morning walk assembly time has been shifted from 6:00 AM to 6:30 AM at Mangaldas Girdhardas Haveli due to sunrise timings.",
    createdAt: "2026-09-10T09:15:00+05:30",
    unread: false,
    context: "Event Update",
  },
  {
    id: "n-security-chrome",
    kind: "security",
    title: "New Sign-In Detected on Chrome (macOS)",
    body: "Your TixOZA account was logged in from Chrome on macOS in Ahmedabad, India. If this was not you, review your active sessions.",
    createdAt: "2026-09-08T14:10:00+05:30",
    unread: false,
    context: "Security Check",
    contextStrong: true,
  },
];

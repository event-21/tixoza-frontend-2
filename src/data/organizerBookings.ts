// Booking Management sample data. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`).

export type BookingStatus = "confirmed" | "pending" | "cancelled" | "checkedin";

export interface PortalBooking {
  id: string;
  event: string;
  attendee: string;
  organizer: string;
  date: string;
  amount: string;
  tickets: string;
  status: BookingStatus;
}

export const BOOKING_SUMMARY = {
  total: 24860,
  growth: 11.2,
  note: "Tickets booked across all live & upcoming events",
  activeEvents: 312,
  prevCycle: "22,354",
  cards: [
    { label: "Confirmed", value: "22,914", note: "Paid & e-ticket issued", footLabel: "Confirmation Rate", footValue: "92.2%" },
    { label: "Cancelled", value: "1,126", note: "Cancelled by user / organizer", footLabel: "Cancel Ratio", footValue: "4.5%", footAccent: true },
    { label: "Pending", value: "820", note: "Awaiting payment confirmation", footLabel: "Oldest Pending", footValue: "42 min ago" },
  ],
  today: "Today: 486 new bookings • ₹18,42,300 booked value",
};

export const BOOKING_TABS: { value: "all" | BookingStatus; label: string; count: number }[] = [
  { value: "all", label: "All Bookings", count: 24860 },
  { value: "confirmed", label: "Confirmed", count: 22914 },
  { value: "pending", label: "Pending", count: 820 },
  { value: "cancelled", label: "Cancelled", count: 1126 },
  { value: "checkedin", label: "Checked-in", count: 9412 },
];

export const BOOKINGS_PER_PAGE = 6;

export const PORTAL_BOOKINGS: PortalBooking[] = [
  { id: "BKG-30481", event: "Suvarn Navratri Premium Dome", attendee: "Riya Mehta", organizer: "Gujarat Heritage Trust", date: "12 Oct 2026, 19:00", amount: "₹4,999", tickets: "2 × Premium Pass", status: "confirmed" },
  { id: "BKG-30480", event: "Arijit Singh Symphony Arena Live", attendee: "Karan Shah", organizer: "LivePulse Entertainment", date: "18 Oct 2026, 20:00", amount: "₹12,450", tickets: "3 × Gold Seat", status: "confirmed" },
  { id: "BKG-30479", event: "Sunburn Beach Electronic Fest", attendee: "Aditya Rao", organizer: "Percept Live India", date: "27 Dec 2026, 16:00", amount: "₹3,500", tickets: "1 × General", status: "pending" },
  { id: "BKG-30478", event: "India vs England T20 Warm-up", attendee: "Neha Patel", organizer: "BCCI Stadium Operations", date: "02 Nov 2026, 14:00", amount: "₹8,000", tickets: "4 × East Stand", status: "cancelled" },
  { id: "BKG-30477", event: "Comic Con India SuperPass", attendee: "Farhan Ali", organizer: "Comic Con Media Group", date: "06 Dec 2026, 11:00", amount: "₹2,899", tickets: "1 × SuperPass", status: "checkedin" },
  { id: "BKG-30476", event: "Zomaland Food & Music Fest", attendee: "Sneha Iyer", organizer: "Zomato Live Experiences", date: "21 Nov 2026, 15:00", amount: "₹5,400", tickets: "2 × Fan Pit", status: "confirmed" },
];

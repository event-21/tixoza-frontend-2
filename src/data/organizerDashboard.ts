// Organizer dashboard sample data. There are no organizer/admin APIs yet (docs/API_INTEGRATION_PLAN.md),
// so the page labels everything "Illustrative Sample Data".

export interface BookingPoint {
  /** yyyy-mm-dd, or yyyy-mm for the 1Y range */
  date: string;
  bookings: number;
  /** Shown in the tooltip header, e.g. "Navratri Gala" */
  note?: string;
  /** Dot on the 30D line */
  marker?: boolean;
}

export type BookingRange = "7D" | "30D" | "90D" | "1Y";

/** Average ticket value used to estimate a day's GMV in the tooltip (24,190 bookings ≈ ₹1.18 Cr). */
export const AVG_TICKET_VALUE = 488;

export const DATE_RANGE_LABEL = "Last 30 Days (1 Oct – 31 Oct 2026)";

export const KPIS = {
  users: { value: 148290, growth: 12.4 },
  organizers: { value: 1845, onboardedThisWeek: 18 },
  events: { value: 3420, live: 284 },
  bookings: { value: 412850, grossVolume: "₹18.4 Cr" },
};

export const PENDING_REVIEW_COUNT = 14;

const OCTOBER = [
  7500, 8050, 8600, 9150, 9750, 10300, 10600, 10650, 10500, 10700, 11450, 12250, 12600, 12900, 13100, 14000, 15700,
  17050, 18700, 20100, 21300, 22300, 23300, 24190, 21700, 18900, 17200, 16450, 16700, 18000, 19750,
];

/** The design quotes this figure for October (it isn't the mean of the sample curve above). */
export const AVG_DAILY_BOOKINGS_30D = 13760;

/** October days that carry a dot on the 30D line, placed as in the design. */
const OCTOBER_MARKERS = new Set([5, 10, 15, 27, 30]);

const iso = (d: Date) => d.toISOString().slice(0, 10);

function october(): BookingPoint[] {
  return OCTOBER.map((bookings, i) => ({
    date: `2026-10-${String(i + 1).padStart(2, "0")}`,
    bookings,
    ...(i === 23 && { note: "Navratri Gala" }),
    ...(OCTOBER_MARKERS.has(i) && { marker: true }),
  }));
}

/** Smooth, repeatable wave so the 90D/1Y views don't change between renders. */
const wave = (i: number, base: number, amp: number) =>
  Math.round(base + amp * Math.sin(i / 4.2) + (amp / 2) * Math.sin(i / 1.7 + 1));

function ninetyDays(): BookingPoint[] {
  const start = new Date(Date.UTC(2026, 7, 3)); // 3 Aug: 59 days before 1 Oct
  const before = Array.from({ length: 59 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    return { date: iso(d), bookings: wave(i, 8200 + i * 12, 900) };
  });
  return [...before, ...october()];
}

function oneYear(): BookingPoint[] {
  // Average daily bookings per month, Nov 2025 – Oct 2026.
  const months = [6900, 7400, 8100, 6800, 7200, 7900, 8400, 7700, 8300, 9100, 9800, 13760];
  return months.map((bookings, i) => {
    const month = (10 + i) % 12; // 0-based, starting November
    const year = month >= 10 ? 2025 : 2026;
    return { date: `${year}-${String(month + 1).padStart(2, "0")}`, bookings };
  });
}

export function bookingSeries(range: BookingRange): BookingPoint[] {
  if (range === "7D") return october().slice(-7);
  if (range === "30D") return october();
  if (range === "90D") return ninetyDays();
  return oneYear();
}

export const EVENT_OVERVIEW = {
  total: 3420,
  rows: [
    { key: "published", label: "Published", count: 2890 },
    { key: "pending", label: "Pending Review", count: 14 },
    { key: "draft", label: "Draft", count: 382 },
    { key: "rejected", label: "Rejected", count: 134 },
  ] as const,
};

export type ActivityStatus = "pending" | "completed" | "monitored" | "suspended" | "active";

export interface ActivityRow {
  id: string;
  kind: "kyc" | "approved" | "ingress" | "refund" | "suspended" | "profile";
  title: string;
  subtitle: string;
  entity: string;
  when: string;
  status: ActivityStatus;
}

export const RECENT_ACTIVITY: ActivityRow[] = [
  {
    id: "a1",
    kind: "kyc",
    title: "Sunburn Live Asia submitted KYC documents",
    subtitle: "Organizer Onboarding Verification",
    entity: "ORG-74192",
    when: "Just now • 14:32",
    status: "pending",
  },
  {
    id: "a2",
    kind: "approved",
    title: "Suvarn Navratri 2026 Mega Arena approved",
    subtitle: "Event Published Live",
    entity: "EVT-90421",
    when: "24 mins ago • 14:08",
    status: "completed",
  },
  {
    id: "a3",
    kind: "ingress",
    title: "Turnstile gate surge alert (Arena 1)",
    subtitle: "High-Volume Ingress Monitoring",
    entity: "ING-10492",
    when: "1 hour ago • 13:25",
    status: "monitored",
  },
  {
    id: "a4",
    kind: "refund",
    title: "Booking #TX-98412 refunded (Attendee cancellation)",
    subtitle: "Payment Reversal Settled",
    entity: "TX-98412",
    when: "3 hours ago • 11:40",
    status: "completed",
  },
  {
    id: "a5",
    kind: "suspended",
    title: "Promoter account suspended for policy breach",
    subtitle: "Security Enforcement Action",
    entity: "ORG-51092",
    when: "5 hours ago • 09:15",
    status: "suspended",
  },
  {
    id: "a6",
    kind: "profile",
    title: "Gujarat Heritage Arts created profile",
    subtitle: "New Organizer Registration",
    entity: "ORG-49210",
    when: "Yesterday • 18:40",
    status: "active",
  },
];

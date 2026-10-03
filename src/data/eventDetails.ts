// Mock event detail records until the events API is wired in.
import { ALL_EVENTS, CATEGORY_META, type EventCategory, type EventItem } from "./events";

export interface TicketTier {
  id: string;
  name: string;
  description: string;
  price: number;
  /** Remaining passes, shown when low */
  remaining?: number;
}

export interface EventHighlight {
  icon: "calendar" | "snowflake" | "music" | "dining" | "ticket" | "users" | "mic" | "trophy";
  title: string;
  subtitle: string;
}

export interface EventDetail {
  id: string;
  title: string;
  category: EventCategory;
  image: string;
  heroTags: { live: string; feature: string; partner: string };
  /** ISO start/end with IST offset */
  startsAt: string;
  endsAt: string;
  scheduleNote: string;
  city: string;
  venue: { name: string; address: string; spot: string; spotNote: string; tags: [string, string] };
  organizer: { name: string; initial: string; bio: string; verified: boolean };
  about: string[];
  highlights: EventHighlight[];
  tiers: TicketTier[];
  sellingFast: boolean;
  salesCloseAt: string;
  policies: { title: string; body: string }[];
}

const TAX_RATE = 0.18;
export const taxFor = (subtotal: number) => Math.round(subtotal * TAX_RATE);

const DEFAULT_POLICIES = (organizer: string) => [
  {
    title: "Refund Conditions",
    body: "Tickets are non-refundable. In the event of unforeseen cancellation or rescheduling by government directive, full refunds will be credited within 7-10 business days.",
  },
  {
    title: "Age Requirements",
    body: "Entry is open to all ages. Children below 5 years enter free when accompanied by a ticket-holding adult; guests under 18 must be accompanied by a guardian.",
  },
  {
    title: "Entry Requirements",
    body: "Carry a valid government photo ID matching the name on the booking. Security screening is mandatory and outside food, beverages and sharp objects are not permitted.",
  },
  {
    title: "QR Policy",
    body: "Each ticket carries a unique QR code that is valid for a single entry per day. Screenshots are accepted, but duplicated or tampered codes will be refused at the gate.",
  },
  {
    title: "Additional Information",
    body: "Parking is subject to availability. Lockers, first-aid and drinking water stations are available on site throughout the event.",
  },
  {
    title: "Terms",
    body: `By purchasing a ticket you agree to the TixOza Terms & Conditions and the venue rules set by ${organizer}. The organizer reserves the right of admission.`,
  },
  {
    title: "Accessibility",
    body: "The venue offers step-free access, accessible restrooms and reserved viewing areas. Contact the organizer in advance to arrange wheelchair assistance.",
  },
];

const SUVARN_NAVRATRI: EventDetail = {
  id: "suvarn-navratri-2026",
  title: "Suvarn Navratri — Premium Dome",
  category: "navratri",
  image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1600&auto=format&fit=crop",
  heroTags: { live: "Live Celebration 2026", feature: "150,000 Sq. Ft. Climate Dome", partner: "Official Ticketing Partner" },
  startsAt: "2026-10-11T19:00:00+05:30",
  endsAt: "2026-10-20T23:00:00+05:30",
  scheduleNote: "Doors open daily at 6:30 PM • Garba starts 7:00 PM • Concludes at 11:00 PM daily",
  city: "Ahmedabad, Gujarat",
  venue: {
    name: "Suvarn Navratri Premium Dome",
    address: "Opp. VR Mall, Dumas Road, Ahmedabad, Gujarat — 395007",
    spot: "Main Dome • Gate 1 & 2",
    spotNote: "Opp. VR Mall Main Concourse",
    tags: ["Valet Parking B", "Metro Shuttle 200m"],
  },
  organizer: {
    name: "WeOne Entertainers",
    initial: "W",
    bio: "Creating large-scale live entertainment experiences and bespoke cultural festivals across India for over 12 years.",
    verified: true,
  },
  about: [
    "Experience the grandest cultural celebration in Gujarat at Suvarn Navratri 2026. Set beneath an engineered climate-controlled mega-dome spanning over 150,000 square feet, this 10-night spectacle redefines traditional Raas-Garba with world-class acoustics, bespoke floral scenography, and unmatched artisan hospitality.",
    "Every evening unfolds with legendary folk music maestros, synchronised ambient lighting, and an expansive polished wooden dance floor engineered specifically for traditional footwork and safety. Indulge in an exclusive curated food boulevard offering heritage Kathiyawadi, Gujarati, and global culinary delicacies, complete with dedicated valet transit and VIP lounge amenities.",
  ],
  highlights: [
    { icon: "calendar", title: "10 Nights", subtitle: "Festive Celebration" },
    { icon: "snowflake", title: "Mega-Dome", subtitle: "Fully Air-Cooled" },
    { icon: "music", title: "Acoustic Wood", subtitle: "Cushioned Arena Floor" },
    { icon: "dining", title: "Royal Dining", subtitle: "Curated Culinary Alley" },
  ],
  tiers: [
    { id: "early-bird", name: "Early Bird Pass", description: "General lawn + artisanal brew", price: 1399, remaining: 18 },
    { id: "general", name: "General Admission", description: "Standard festival grounds & craft alley entry", price: 1799 },
    { id: "vip", name: "VIP Sky Lounge", description: "Elevated viewing deck, fast-track Gate 2 entry", price: 2499 },
  ],
  sellingFast: true,
  salesCloseAt: "2026-10-23T23:59:00+05:30",
  policies: DEFAULT_POLICIES("WeOne Entertainers"),
};

const CATEGORY_HIGHLIGHTS: Record<EventCategory, EventHighlight[]> = {
  music: [
    { icon: "music", title: "Live Set", subtitle: "Headline Performance" },
    { icon: "mic", title: "Pro Audio", subtitle: "Arena Sound System" },
    { icon: "users", title: "Open Floor", subtitle: "Standing & Seated Zones" },
    { icon: "dining", title: "Food Court", subtitle: "Curated Vendors" },
  ],
  sports: [
    { icon: "trophy", title: "Match Day", subtitle: "Live Action" },
    { icon: "users", title: "Fan Zones", subtitle: "Team Supporter Stands" },
    { icon: "ticket", title: "Fast Entry", subtitle: "Dedicated Gates" },
    { icon: "dining", title: "Concessions", subtitle: "Snacks & Beverages" },
  ],
  navratri: SUVARN_NAVRATRI.highlights,
  comedy: [
    { icon: "mic", title: "Standup Set", subtitle: "90-Minute Special" },
    { icon: "users", title: "Intimate Hall", subtitle: "Every Seat Close" },
    { icon: "ticket", title: "Assigned Seats", subtitle: "Pick Your Tier" },
    { icon: "dining", title: "Café", subtitle: "Pre-show Bites" },
  ],
  food: [
    { icon: "dining", title: "50+ Stalls", subtitle: "Regional Specials" },
    { icon: "music", title: "Live Music", subtitle: "Evening Sets" },
    { icon: "users", title: "Family Zone", subtitle: "Kids Welcome" },
    { icon: "calendar", title: "All Day", subtitle: "Open Till Late" },
  ],
  workshop: [
    { icon: "users", title: "Small Batch", subtitle: "Hands-on Sessions" },
    { icon: "mic", title: "Expert Led", subtitle: "Industry Mentors" },
    { icon: "ticket", title: "Certificate", subtitle: "On Completion" },
    { icon: "dining", title: "Refreshments", subtitle: "Included" },
  ],
};

const roundTo = (n: number, step: number) => Math.round(n / step) * step - 1;

/** Builds a detail record for a listing event so every card links to a working page. */
function fromListing(event: EventItem): EventDetail {
  const meta = CATEGORY_META[event.category];
  const venueName = event.venue.split(",")[0];
  const start = new Date(event.startsAt).getTime();
  const iso = (ms: number) => new Date(ms + 5.5 * 3600_000).toISOString().slice(0, 19) + "+05:30";
  const base = Math.max(event.price, 199);
  const general = Math.max(roundTo(base * 1.3, 50), base + 100);
  const vip = Math.max(roundTo(base * 1.8, 50), general + 200);
  const organizer = "TixOza Live";

  return {
    id: event.id,
    title: event.title,
    category: event.category,
    image: event.image.replace("w=800", "w=1600"),
    heroTags: { live: `${meta.badge} 2026`, feature: venueName, partner: "Official Ticketing Partner" },
    startsAt: event.startsAt,
    endsAt: iso(start + 4 * 3600_000),
    scheduleNote: "Gates open 60 minutes before start • Please arrive early for security checks",
    city: event.location === "online" ? "Online" : "Ahmedabad, Gujarat",
    venue: {
      name: venueName,
      address: `${event.venue}, Gujarat`,
      spot: `${venueName} • Main Gate`,
      spotNote: event.venue,
      tags: ["Parking Available", "Metro Shuttle"],
    },
    organizer: {
      name: organizer,
      initial: "T",
      bio: "TixOza's in-house live team curating concerts, sports nights and cultural experiences across Gujarat.",
      verified: true,
    },
    about: [
      `${event.title} brings one of the most anticipated ${meta.label.toLowerCase()} experiences to ${venueName}. Expect a high-energy line-up, thoughtfully planned seating and smooth entry for every ticket holder.`,
      "Book early to lock in the best tier — prices step up as each allocation sells out. All tickets are delivered instantly as secure QR passes in your TixOza account.",
    ],
    highlights: CATEGORY_HIGHLIGHTS[event.category],
    tiers: [
      { id: "early-bird", name: "Early Bird Pass", description: "Limited allocation at the best price", price: base, remaining: 24 },
      { id: "general", name: "General Admission", description: "Standard entry to the main area", price: general },
      { id: "vip", name: "VIP", description: "Premium viewing area with fast-track entry", price: vip },
    ],
    sellingFast: true,
    salesCloseAt: iso(start - 2 * 3600_000),
    policies: DEFAULT_POLICIES(organizer),
  };
}

export function getEventDetail(id: string): EventDetail | null {
  if (id === SUVARN_NAVRATRI.id) return SUVARN_NAVRATRI;
  const event = ALL_EVENTS.find((e) => e.id === id);
  return event ? fromListing(event) : null;
}

export const FEATURED_DETAIL_ID = SUVARN_NAVRATRI.id;

// IST-pinned formatting keeps server and client output identical.
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", ...opts }).format(new Date(iso));

/** "11 Oct 2026" */
export const formatDay = (iso: string) => fmt(iso, { day: "numeric", month: "short", year: "numeric" });
/** "Sunday, 11 Oct 2026" */
export const formatFullDay = (iso: string) =>
  fmt(iso, { weekday: "long", day: "numeric", month: "short", year: "numeric" }).replace(/^(\w+) /, "$1, ");
/** "7:00 PM" */
export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
/** { month: "OCT", day: "11" } */
export const calendarBadge = (iso: string) => ({
  month: fmt(iso, { month: "short" }).toUpperCase(),
  day: fmt(iso, { day: "numeric" }),
});
export const isSameDay = (a: string, b: string) => formatDay(a) === formatDay(b);

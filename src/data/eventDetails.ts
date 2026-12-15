// Mock event detail records until the events API is wired in.
import { ALL_EVENTS, CATEGORY_META, type EventCategory, type EventItem } from "./events";

export interface TicketTier {
  id: string;
  name: string;
  description: string;
  price: number;
  /** Short area label shown in order summaries, e.g. "Elevated Deck" */
  area: string;
  /** Inclusions shown on the confirmation pass, e.g. "Dedicated Deck Access • Express Gate 4" */
  perks?: string;
  /** One-line entitlement printed on the gate pass, e.g. "Tier 1 Entry • Level 2 Deck Access" */
  passNote?: string;
  /** Remaining passes, shown when low */
  remaining?: number;
  /** API events: per-order cap from the backend */
  maxPerOrder?: number;
  /** API events: why the tier can't be bought right now, e.g. "Sold out" */
  unavailableReason?: string;
}

export interface EventHighlight {
  /** Left out for API events: the icon is then picked from the title. */
  icon?: "calendar" | "snowflake" | "music" | "dining" | "ticket" | "users" | "mic" | "trophy";
  title: string;
  subtitle: string;
}

export interface EventDetail {
  /** Mock id, or the API slug */
  id: string;
  title: string;
  /** One of `EventCategory`, or free text from the API */
  category: string;
  image: string;
  /** Every photo of the event, main one first (API events). Shown as a gallery when there is more than one. */
  gallery?: { src: string; caption: string }[];
  heroTags: { live: string; feature: string; partner: string };
  /** ISO start/end with IST offset */
  startsAt: string;
  endsAt: string;
  scheduleNote: string;
  /** Gate-opening note shown on passes; falls back to scheduleNote */
  gatesNote?: string;
  city: string;
  venue: {
    name: string;
    address: string;
    spot: string;
    spotNote: string;
    tags: [string, string];
    /** Sub-area appended to the venue name on the confirmation, e.g. "West Promenade" */
    subArea?: string;
    /** Entry gates, e.g. "Gate 4 & 5" */
    gates?: string;
    /** Latitude / longitude for the gate pass map footer */
    coords?: [number, number];
  };
  organizer: { name: string; initial: string; bio: string; verified: boolean; slug?: string };
  about: string[];
  highlights: EventHighlight[];
  tiers: TicketTier[];
  sellingFast: boolean;
  salesCloseAt: string;
  policies: { title: string; body: string }[];
  /** API events only: refund flag and its terms, shown openly instead of inside the policy accordion */
  refund?: { refundable: boolean; terms: string };
  /** API events only: venue facilities, shown as chips near the top */
  facilities?: string[];
  /** API events only: convenience fee per paid ticket (no GST). Mock events use the legacy fee + tax. */
  convenienceFee?: number;
  /** API events only: the event has already ended */
  isPast?: boolean;
}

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
    { id: "early-bird", name: "Early Bird Pass", description: "General lawn + artisanal brew", price: 1399, area: "General Arena", remaining: 18 },
    { id: "general", name: "General Admission", description: "Standard festival grounds & craft alley entry", price: 1799, area: "Festival Grounds" },
    { id: "vip", name: "VIP Sky Lounge", description: "Elevated viewing deck, fast-track Gate 2 entry", price: 2499, area: "Elevated Deck" },
  ],
  sellingFast: true,
  salesCloseAt: "2026-10-23T23:59:00+05:30",
  policies: DEFAULT_POLICIES("WeOne Entertainers"),
};

const INDIE_NIGHTS: EventDetail = {
  ...SUVARN_NAVRATRI,
  id: "ahmedabad-indie-nights-2026",
  title: "Ahmedabad Indie Nights 2026",
  category: "music",
  image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=1600&auto=format&fit=crop",
  heroTags: { live: "Live Experience", feature: "Open-air Riverfront Stage", partner: "Official Ticketing Partner" },
  startsAt: "2026-10-24T18:30:00+05:30",
  endsAt: "2026-10-24T23:30:00+05:30",
  scheduleNote: "Turnstiles open 5:00 PM IST • Early check-in strongly advised",
  gatesNote: "Gates open 5:00 PM IST (Early check-in recommended)",
  venue: {
    name: "Riverfront Event Ground",
    subArea: "West Promenade",
    gates: "Gate 4 & 5",
    coords: [23.03, 72.5714],
    address: "Sabarmati Riverfront, Ahmedabad, Gujarat 380009",
    spot: "Riverfront Stage • Gate A",
    spotNote: "Near Ellis Bridge Promenade",
    tags: ["Valet Parking A", "Metro Shuttle 400m"],
  },
  about: [
    "Ahmedabad Indie Nights brings the country's most exciting independent artists to an open-air riverfront stage for one unforgettable evening of live music.",
    "Expect back-to-back sets, immersive stage lighting, artisan food stalls and an elevated VIP deck overlooking the Sabarmati.",
  ],
  highlights: [
    { icon: "music", title: "8 Artists", subtitle: "Back-to-back Sets" },
    { icon: "mic", title: "Live Stage", subtitle: "Riverfront Open-Air" },
    { icon: "users", title: "VIP Deck", subtitle: "Elevated Viewing" },
    { icon: "dining", title: "Food Alley", subtitle: "Artisan Vendors" },
  ],
  tiers: [
    { id: "early-bird", name: "Early Bird Festival Pass", description: "General arena + river stage access", price: 1399, area: "General Arena", perks: "General Arena Admission • River Stage Access • Gate 5", passNote: "General Entry • River Stage Access", remaining: 18 },
    { id: "general", name: "General Admission", description: "Standard festival grounds & craft alley entry", price: 1799, area: "Festival Grounds", perks: "Festival Grounds Admission • Craft Alley • Gate 5" },
    { id: "vip", name: "VIP Sky Lounge", description: "Elevated viewing deck, fast-track Gate 4 entry", price: 2499, area: "Elevated Deck", perks: "Dedicated Deck Access • Complimentary Beverage Pass • Express Gate 4", passNote: "Tier 1 Entry • Level 2 Deck Access" },
  ],
  salesCloseAt: "2026-10-24T16:00:00+05:30",
};

const SUFI_FEST: EventDetail = {
  ...INDIE_NIGHTS,
  id: "ahmedabad-sufi-fusion-fest-2026",
  title: "Ahmedabad Sufi & Fusion Music Fest 2026",
  image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1600&auto=format&fit=crop",
  startsAt: "2026-11-14T19:00:00+05:30",
  endsAt: "2026-11-14T23:30:00+05:30",
  about: [
    "An evening of Sufi qawwali, folk fusion and contemporary sets on the Sabarmati riverfront, featuring celebrated vocalists and live ensembles.",
    "Arrive early for the riverside food alley and sunset warm-up acts before the headline performance.",
  ],
  tiers: [
    { id: "early-bird", name: "Early Bird GA Pass", description: "General admission on the riverfront lawn", price: 999, area: "General Arena", perks: "General Arena Admission • River Stage Access • Gate 5" },
    { id: "general", name: "General Admission", description: "Standard festival entry", price: 1299, area: "Festival Grounds" },
    { id: "vip", name: "VIP Sky Lounge", description: "Elevated deck with express entry", price: 2499, area: "Elevated Deck", perks: "Dedicated Deck Access • Express Gate 4" },
  ],
  salesCloseAt: "2026-11-14T16:00:00+05:30",
};

const LAUGHTER_TOUR: EventDetail = {
  ...SUVARN_NAVRATRI,
  id: "zakir-khan-laughter-tour-2027",
  title: "All India Laughter Tour: Zakir Khan Live",
  category: "comedy",
  image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=1600&auto=format&fit=crop",
  heroTags: { live: "Comedy Festival 2027", feature: "EKA Club Arena", partner: "Official Ticketing Partner" },
  startsAt: "2027-01-17T18:30:00+05:30",
  endsAt: "2027-01-17T21:00:00+05:30",
  scheduleNote: "Doors open 5:30 PM IST • Show starts 6:30 PM sharp",
  city: "Ahmedabad, Gujarat",
  venue: {
    name: "EKA Club Arena",
    subArea: "Kankaria Lake",
    address: "Kankaria Lake, Maninagar, Ahmedabad, Gujarat 380008",
    spot: "EKA Arena • Main Hall",
    spotNote: "Kankaria Lakefront Entrance",
    tags: ["Valet Parking", "BRTS 300m"],
  },
  organizer: { ...SUVARN_NAVRATRI.organizer },
  about: [
    "Zakir Khan brings his All India Laughter Tour to Ahmedabad with a brand-new hour of stories, observations and his trademark sakht launda wit.",
    "Seating is tiered across the arena with a premium VIP lounge offering the closest view of the stage.",
  ],
  highlights: [
    { icon: "mic", title: "New Special", subtitle: "90-Minute Set" },
    { icon: "users", title: "Arena Seating", subtitle: "Tiered Views" },
    { icon: "ticket", title: "VIP Lounge", subtitle: "Front Rows" },
    { icon: "dining", title: "Café Bar", subtitle: "Pre-show Bites" },
  ],
  tiers: [
    { id: "early-bird", name: "Early Bird Pass", description: "Upper tier seating", price: 799, area: "Upper Tier" },
    { id: "general", name: "General Admission", description: "Mid tier seating", price: 1199, area: "Mid Tier" },
    { id: "vip", name: "VIP Sky Lounge", description: "Front rows with lounge access", price: 2499, area: "VIP Lounge", perks: "Front Row Seating • Lounge Access • Express Entry" },
  ],
  salesCloseAt: "2027-01-17T16:00:00+05:30",
};

const GHAZAL_NIGHT: EventDetail = {
  ...LAUGHTER_TOUR,
  id: "gujarat-heritage-symphony-ghazal-night",
  title: "Gujarat Heritage Classical Symphony & Ghazal Night",
  category: "music",
  image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1600&auto=format&fit=crop",
  heroTags: { live: "Classical Series 2025", feature: "Pandit Deendayal Auditorium", partner: "Official Ticketing Partner" },
  startsAt: "2025-12-05T20:00:00+05:30",
  endsAt: "2025-12-05T22:30:00+05:30",
  scheduleNote: "Doors open 7:15 PM IST • Concert begins 8:00 PM",
  venue: {
    name: "Pandit Deendayal Upadhyay Auditorium",
    subArea: "Bodakdev",
    address: "Bodakdev, Ahmedabad, Gujarat 380054",
    spot: "Main Auditorium • Gate 1",
    spotNote: "Bodakdev Cultural Precinct",
    tags: ["Parking Available", "BRTS 500m"],
  },
  about: [
    "An evening of Gujarat's classical heritage, pairing a full symphony ensemble with celebrated ghazal vocalists.",
    "Executive Premium Seating offers the best acoustics in the hall with priority entry.",
  ],
  tiers: [
    { id: "early-bird", name: "Early Bird Pass", description: "Balcony seating", price: 699, area: "Balcony" },
    { id: "general", name: "General Admission", description: "Stalls seating", price: 999, area: "Stalls" },
    { id: "vip", name: "Executive Premium Seating", description: "Front stalls with priority entry", price: 1799, area: "Front Stalls" },
  ],
  salesCloseAt: "2025-12-05T18:00:00+05:30",
};

const SUNBURN_GARRIX: EventDetail = {
  ...INDIE_NIGHTS,
  id: "sunburn-arena-martin-garrix-2026",
  title: "Sunburn Arena Ahmedabad: Martin Garrix Live 2026",
  image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1600&auto=format&fit=crop",
  heroTags: { live: "Sunburn Arena 2026", feature: "Riverfront Main Stage", partner: "Official Ticketing Partner" },
  startsAt: "2026-03-08T17:00:00+05:30",
  endsAt: "2026-03-08T23:00:00+05:30",
  scheduleNote: "Gates open 4:00 PM IST • Martin Garrix headlines at 9:00 PM",
  about: [
    "Sunburn Arena brings Martin Garrix to the Sabarmati riverfront for a full-production EDM night with pyrotechnics and support DJs.",
    "Early Bird Festival Passes include river stage access and express entry through Gate 5.",
  ],
  salesCloseAt: "2026-03-08T14:00:00+05:30",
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
      { id: "early-bird", name: "Early Bird Pass", description: "Limited allocation at the best price", price: base, area: "General Area", remaining: 24 },
      { id: "general", name: "General Admission", description: "Standard entry to the main area", price: general, area: "Main Area" },
      { id: "vip", name: "VIP", description: "Premium viewing area with fast-track entry", price: vip, area: "Premium Zone" },
    ],
    sellingFast: true,
    salesCloseAt: iso(start - 2 * 3600_000),
    policies: DEFAULT_POLICIES(organizer),
  };
}

export function getEventDetail(id: string): EventDetail | null {
  if (id === SUVARN_NAVRATRI.id) return SUVARN_NAVRATRI;
  if (id === INDIE_NIGHTS.id) return INDIE_NIGHTS;
  if (id === SUFI_FEST.id) return SUFI_FEST;
  if (id === LAUGHTER_TOUR.id) return LAUGHTER_TOUR;
  if (id === GHAZAL_NIGHT.id) return GHAZAL_NIGHT;
  if (id === SUNBURN_GARRIX.id) return SUNBURN_GARRIX;
  const event = ALL_EVENTS.find((e) => e.id === id);
  return event ? fromListing(event) : null;
}

export const FEATURED_DETAIL_ID = SUVARN_NAVRATRI.id;
/** Event used for the checkout preview when no order is passed in the URL */
export const DEMO_CHECKOUT_EVENT_ID = INDIE_NIGHTS.id;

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

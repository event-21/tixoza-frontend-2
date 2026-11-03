// Mock-mode dataset (NEXT_PUBLIC_API_MOCK=1). Dates are relative to today so events stay upcoming.
import type { Profile } from "../auth";
import type { ApiOrderDetail, ApiOrderListItem, ApiOrderTicket, PassStatus } from "../attendee";
import type { ApiEventDetail, ApiOrganizerSummary, ApiTicketType } from "../types";

/** Login for mock mode; shown in docs/MOCK_MODE.md */
export const MOCK_USER = { email: "test@tixoza.dev", password: "Test@1234" };
/** Logging in with this email shows the "verify your email" path */
export const MOCK_UNVERIFIED_EMAIL = "unverified@tixoza.dev";
/** Same password as MOCK_USER; signs in as an organizer (lands on the organizer dashboard) */
export const MOCK_ORGANIZER_EMAIL = "organizer@tixoza.dev";

const DAY = 86_400_000;
const IST = 5.5 * 3_600_000;

/** ISO with +05:30 for `days` from today at `hour`:`minute` IST */
export function istAt(days: number, hour: number, minute = 0) {
  const now = Date.now();
  const istMidnight = Math.floor((now + IST) / DAY) * DAY - IST;
  const t = istMidnight + days * DAY + (hour * 60 + minute) * 60_000;
  return new Date(t + IST).toISOString().slice(0, 19) + "+05:30";
}

const IMG = (id: string) => `https://images.unsplash.com/${id}?q=80&w=1200&auto=format&fit=crop`;

const ORGANIZERS: Record<string, ApiOrganizerSummary> = {
  tixoza: {
    id: "org-tixoza",
    slug: "tixoza-live",
    url: "/api/public/v1/organizers/tixoza-live",
    organization_name: "TixOza Live",
    short_bio: "In-house live team curating concerts, comedy nights and cultural experiences across Gujarat.",
    city: "Ahmedabad",
    country: "India",
    is_verified: true,
    published_at: istAt(-200, 10),
  },
  garba: {
    id: "org-garba",
    slug: "karnavati-cultural-club",
    url: "/api/public/v1/organizers/karnavati-cultural-club",
    organization_name: "Karnavati Cultural Club",
    short_bio: "Organising Ahmedabad's biggest Navratri and folk festivals since 2004.",
    city: "Ahmedabad",
    country: "India",
    is_verified: true,
    published_at: istAt(-400, 10),
  },
  indie: {
    id: "org-indie",
    slug: "indie-collective",
    url: "/api/public/v1/organizers/indie-collective",
    organization_name: "Indie Collective",
    short_bio: "Small venues, big sounds. Independent music nights in Surat and Mumbai.",
    city: "Surat",
    country: "India",
    is_verified: false,
    published_at: istAt(-90, 10),
  },
};

interface Tier {
  name: string;
  price: number;
  quantity: number;
  sold: number;
  description?: string;
  /** Days relative to today; defaults: started 30 days ago, ends at event start */
  salesStart?: number;
  salesEnd?: number;
  maxPerOrder?: number;
}

interface Seed {
  slug: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  /** Start day relative to today, IST hour */
  day: number;
  hour: number;
  durationHours: number;
  city: string;
  venue: string;
  address: string;
  coords?: [number, number];
  image: string;
  organizer: keyof typeof ORGANIZERS;
  featured?: boolean;
  refundable?: boolean;
  fee?: number;
  tiers: Tier[];
  highlights?: string[];
  facilities?: string[];
  policies?: { title: string; body: string }[];
  views?: number;
}

const SEEDS: Seed[] = [
  {
    slug: "sunburn-arena-ahmedabad",
    title: "Sunburn Arena ft. Martin Garrix",
    category: "music",
    description:
      "Asia's biggest dance music festival brings Martin Garrix to Ahmedabad for one night only.\nExpect a full production stage, pyro and a three-hour headline set.",
    tags: ["EDM", "Festival", "Night"],
    day: 4,
    hour: 18,
    durationHours: 6,
    city: "Ahmedabad",
    venue: "Sardar Patel Stadium",
    address: "Navrangpura, Ahmedabad, Gujarat 380009",
    coords: [23.0469, 72.5544],
    image: IMG("photo-1470225620780-dba8ba36b745"),
    organizer: "tixoza",
    featured: true,
    refundable: true,
    fee: 49,
    tiers: [
      { name: "Early Bird", price: 1499, quantity: 500, sold: 500, description: "Limited allocation" },
      { name: "General Admission", price: 1999, quantity: 3000, sold: 2650, description: "Main floor access" },
      { name: "VIP Deck", price: 4999, quantity: 200, sold: 120, description: "Elevated deck, fast-lane entry", maxPerOrder: 4 },
    ],
    highlights: ["Martin Garrix live", "360° LED stage", "Food court", "Fast-lane entry"],
    facilities: ["Parking", "Lockers", "First aid", "Water stations"],
    policies: [{ title: "Age Limit", body: "Entry for 18+ only. Carry a government photo ID." }],
    views: 5400,
  },
  {
    slug: "zakir-khan-live-ahmedabad",
    title: "Zakir Khan Live – Tathastu Tour",
    category: "comedy",
    description: "India's favourite storyteller returns with an all-new hour of stand-up.",
    tags: ["Stand-up", "Hindi"],
    day: 2,
    hour: 19,
    durationHours: 2,
    city: "Ahmedabad",
    venue: "Pandit Dindayal Auditorium",
    address: "Bodakdev, Ahmedabad, Gujarat 380054",
    image: IMG("photo-1585699324551-f6c309eedeca"),
    organizer: "tixoza",
    featured: true,
    refundable: true,
    fee: 30,
    tiers: [
      { name: "Silver", price: 799, quantity: 400, sold: 380 },
      { name: "Gold", price: 1299, quantity: 200, sold: 195, description: "Rows A–F" },
    ],
    highlights: ["All-new material", "90 minutes", "Hindi"],
    facilities: ["Air conditioned", "Wheelchair access"],
    views: 3100,
  },
  {
    slug: "navratri-garba-mahotsav",
    title: "Navratri Grand Garba Mahotsav",
    category: "navratri",
    description: "Nine nights of garba with live orchestra, traditional décor and a best-dressed contest every night.",
    tags: ["Garba", "Festival", "Family"],
    day: 9,
    hour: 20,
    durationHours: 5,
    city: "Ahmedabad",
    venue: "Karnavati Club Grounds",
    address: "SG Highway, Ahmedabad, Gujarat 380015",
    image: IMG("photo-1501281668745-f7f57925c3b4"),
    organizer: "garba",
    featured: true,
    refundable: false,
    fee: 20,
    tiers: [
      { name: "Single Night Pass", price: 499, quantity: 2000, sold: 900 },
      { name: "Couple Pass", price: 899, quantity: 500, sold: 210, description: "Entry for two" },
    ],
    highlights: ["Live orchestra", "Best-dressed contest", "Food stalls"],
    facilities: ["Parking", "Cloak room"],
    views: 2200,
  },
  {
    slug: "indie-acoustic-nights-surat",
    title: "Indie Acoustic Nights",
    category: "music",
    description: "An intimate evening of acoustic sets from four of Gujarat's best independent artists.",
    tags: ["Acoustic", "Indie"],
    day: 6,
    hour: 21,
    durationHours: 3,
    city: "Surat",
    venue: "The Courtyard",
    address: "Vesu, Surat, Gujarat 395007",
    image: IMG("photo-1511671782779-c97d3d27a1d4"),
    organizer: "indie",
    refundable: true,
    fee: 15,
    tiers: [{ name: "General", price: 399, quantity: 150, sold: 40 }],
    highlights: ["4 artists", "Seated"],
    views: 640,
  },
  {
    slug: "ui-ux-design-workshop",
    title: "Creative UI/UX Design Workshop",
    category: "workshop",
    description: "A hands-on Saturday workshop on design systems, prototyping and usability testing. Laptop required.",
    tags: ["Design", "Hands-on"],
    day: 12,
    hour: 11,
    durationHours: 5,
    city: "Ahmedabad",
    venue: "Ahmedabad University Amphitheatre",
    address: "Navrangpura, Ahmedabad, Gujarat 380009",
    image: IMG("photo-1565193566173-7a0ee3dbe261"),
    organizer: "tixoza",
    refundable: true,
    fee: 25,
    tiers: [
      { name: "Student", price: 699, quantity: 40, sold: 12, description: "Valid student ID required" },
      { name: "Professional", price: 1299, quantity: 60, sold: 20 },
    ],
    highlights: ["Certificate", "Lunch included", "Small batch"],
    views: 410,
  },
  {
    slug: "startup-growth-masterclass",
    title: "Startup Growth Masterclass",
    category: "workshop",
    description: "Free evening masterclass on early-stage growth, with a founder Q&A.",
    tags: ["Startups", "Free"],
    day: 3,
    hour: 18,
    durationHours: 2,
    city: "Gandhinagar",
    venue: "GIFT City Club",
    address: "GIFT City, Gandhinagar, Gujarat 382355",
    image: IMG("photo-1492684223066-81342ee5ff30"),
    organizer: "tixoza",
    refundable: false,
    fee: 0,
    tiers: [{ name: "Free Pass", price: 0, quantity: 300, sold: 120, maxPerOrder: 2 }],
    highlights: ["Founder Q&A", "Networking"],
    views: 820,
  },
  {
    slug: "gourmet-food-festival",
    title: "Ahmedabad Gourmet Food Festival",
    category: "food",
    description: "Sixty stalls, live cooking stages and a dessert alley along the riverfront.",
    tags: ["Food", "Family"],
    day: 16,
    hour: 17,
    durationHours: 6,
    city: "Ahmedabad",
    venue: "Riverfront Event Centre",
    address: "Sabarmati Riverfront, Ahmedabad, Gujarat 380009",
    image: IMG("photo-1555396273-367ea4eb4db5"),
    organizer: "tixoza",
    refundable: true,
    fee: 10,
    tiers: [
      { name: "Entry", price: 199, quantity: 5000, sold: 800 },
      { name: "Tasting Pass", price: 799, quantity: 300, sold: 0, description: "10 tasting coupons", salesStart: 5 },
    ],
    highlights: ["60+ stalls", "Live cooking", "Kids zone"],
    views: 950,
  },
  {
    slug: "rr-vs-gt-cricket-night",
    title: "Gujarat Titans vs Rajasthan Royals",
    category: "sports",
    description: "Floodlit T20 clash at the world's largest cricket stadium.",
    tags: ["Cricket", "T20"],
    day: 21,
    hour: 19,
    durationHours: 4,
    city: "Ahmedabad",
    venue: "Narendra Modi Stadium",
    address: "Motera, Ahmedabad, Gujarat 380005",
    coords: [23.0916, 72.5975],
    image: IMG("photo-1540747913346-19e32dc3e97e"),
    organizer: "tixoza",
    featured: true,
    refundable: true,
    fee: 40,
    tiers: [
      { name: "Lower Tier", price: 1500, quantity: 20000, sold: 9000 },
      { name: "Premium Pavilion", price: 6000, quantity: 1000, sold: 600 },
    ],
    highlights: ["Floodlit match", "Fan zone"],
    facilities: ["Parking", "Metro shuttle"],
    views: 7200,
  },
  {
    slug: "mumbai-jazz-evening",
    title: "Mumbai Jazz Evening",
    category: "music",
    description: "Classic jazz standards by the Bombay Jazz Quartet.",
    tags: ["Jazz"],
    day: 27,
    hour: 20,
    durationHours: 3,
    city: "Mumbai",
    venue: "NCPA Experimental Theatre",
    address: "Nariman Point, Mumbai, Maharashtra 400021",
    image: IMG("photo-1514525253161-7a46d19cd819"),
    organizer: "indie",
    refundable: true,
    fee: 35,
    tiers: [{ name: "Standard", price: 1200, quantity: 250, sold: 60 }],
    views: 300,
  },
  {
    slug: "open-mic-comedy-night",
    title: "Open Mic Comedy Night",
    category: "comedy",
    description: "Ten new comics, five minutes each. You decide who comes back next month.",
    tags: ["Open mic"],
    day: 0,
    hour: 21,
    durationHours: 2,
    city: "Gandhinagar",
    venue: "Infocity Club",
    address: "Infocity, Gandhinagar, Gujarat 382009",
    image: IMG("photo-1585699324551-f6c309eedeca"),
    organizer: "indie",
    refundable: false,
    fee: 10,
    tiers: [{ name: "Entry", price: 249, quantity: 80, sold: 80 }],
    views: 150,
  },
  {
    slug: "heritage-half-marathon",
    title: "Gujarat Heritage Half Marathon",
    category: "sports",
    description: "21 km through Ahmedabad's old city and riverfront. Timing chip and finisher medal included.",
    tags: ["Running"],
    day: -12,
    hour: 6,
    durationHours: 4,
    city: "Ahmedabad",
    venue: "Sabarmati Riverfront Promenade",
    address: "Ahmedabad, Gujarat 380009",
    image: IMG("photo-1452626038306-9aae5e071dd3"),
    organizer: "tixoza",
    refundable: true,
    fee: 20,
    tiers: [{ name: "Runner", price: 650, quantity: 2000, sold: 1700 }],
    views: 1800,
  },
];

function buildEvent(seed: Seed): ApiEventDetail {
  const start = istAt(seed.day, seed.hour);
  const end = new Date(Date.parse(start) + seed.durationHours * 3_600_000 + IST).toISOString().slice(0, 19) + "+05:30";
  const ticketTypes: ApiTicketType[] = seed.tiers.map((t, i) => ({
    id: `${seed.slug}-tt-${i + 1}`,
    name: t.name,
    description: t.description ?? "",
    price: t.price.toFixed(2),
    currency: "INR",
    quantity: t.quantity,
    is_active: true,
    sales_start: istAt(t.salesStart ?? -30, 10),
    sales_end: t.salesEnd !== undefined ? istAt(t.salesEnd, 23) : start,
    max_per_order: t.maxPerOrder ?? 10,
  }));
  const byType = seed.tiers.map((t, i) => ({
    ticket_type_id: ticketTypes[i].id,
    name: t.name,
    total: t.quantity,
    reserved: 0,
    sold: t.sold,
    available: t.quantity - t.sold,
    status: t.quantity - t.sold > 0 ? "on_sale" : "sold_out",
  }));
  const capacity = byType.reduce((n, b) => n + b.total, 0);
  const sold = byType.reduce((n, b) => n + b.sold, 0);
  const active = seed.tiers.filter((t) => t.quantity > t.sold && (t.salesStart ?? -30) <= 0);
  return {
    id: `evt-${seed.slug}`,
    slug: seed.slug,
    title: seed.title,
    description: seed.description,
    tags: seed.tags,
    price: active.length ? Math.min(...active.map((t) => t.price)) : null,
    is_featured: !!seed.featured,
    is_refundable: !!seed.refundable,
    start_at: start,
    end_at: end,
    venue: {
      city: seed.city,
      country: "India",
      venue: seed.venue,
      address: seed.address,
      latitude: seed.coords?.[0] ?? null,
      longitude: seed.coords?.[1] ?? null,
    },
    organizer: ORGANIZERS[seed.organizer],
    currency: "INR",
    category: seed.category,
    image: seed.image,
    url: `/api/public/v1/events/${seed.slug}`,
    is_saved: false,
    ticket_types: ticketTypes,
    availability: {
      by_type: byType,
      totals: { capacity, reserved: 0, sold, available: capacity - sold, status: capacity > sold ? "on_sale" : "sold_out" },
    },
    attachments: [],
    facilities: seed.facilities ?? [],
    highlights: seed.highlights ?? [],
    policies: seed.policies ?? [],
    timezone: "Asia/Kolkata",
    convenience_fee: (seed.fee ?? 0).toFixed(2),
    total_views: seed.views ?? 100,
    unique_visitors: Math.round((seed.views ?? 100) * 0.6),
  };
}

export const buildEvents = () => SEEDS.map(buildEvent);
export const buildOrganizers = () => Object.values(ORGANIZERS);

export function buildProfile(): Profile {
  return {
    id: "user-mock-1",
    email: MOCK_USER.email,
    name: "Riya Shah",
    phone: "9876543210",
    dob: null,
    avatar: null,
    timezone: "Asia/Kolkata",
    city: "Ahmedabad",
    is_email_verified: true,
    is_phone_verified: true,
    role: "attendee",
    date_joined: istAt(-220, 12),
    events_attended: 3,
    password_changed_at: istAt(-60, 12),
  };
}

/** The mock keeps one profile; signing in as the organizer swaps it for this one. */
export function buildOrganizerProfile(): Profile {
  return {
    ...buildProfile(),
    id: "user-mock-organizer",
    email: MOCK_ORGANIZER_EMAIL,
    name: "Karan Mehta",
    phone: "9825012345",
    role: "organizer",
    events_attended: 0,
  };
}

/** Saved event slugs at the start of a mock session */
export const INITIAL_SAVED = ["navratri-garba-mahotsav", "mumbai-jazz-evening"];

interface OrderSeed {
  code: string;
  slug: string;
  status: "paid" | "refunded" | "cancelled";
  createdDays: number;
  lines: { tier: number; qty: number }[];
  /** One pass_status per ticket */
  passes: PassStatus[];
  refundAmount?: number;
}

const ORDER_SEEDS: OrderSeed[] = [
  { code: "TXL-MOCK-1001", slug: "sunburn-arena-ahmedabad", status: "paid", createdDays: -10, lines: [{ tier: 2, qty: 2 }, { tier: 1, qty: 1 }], passes: ["valid", "valid", "valid"] },
  { code: "TXL-MOCK-1002", slug: "zakir-khan-live-ahmedabad", status: "paid", createdDays: -3, lines: [{ tier: 1, qty: 2 }], passes: ["valid", "valid"] },
  { code: "TXL-MOCK-0901", slug: "heritage-half-marathon", status: "paid", createdDays: -40, lines: [{ tier: 0, qty: 1 }], passes: ["scanned"] },
  { code: "TXL-MOCK-0950", slug: "rr-vs-gt-cricket-night", status: "refunded", createdDays: -15, lines: [{ tier: 0, qty: 2 }], passes: ["refunded", "refunded"], refundAmount: 3000 },
];

export function buildOrders(events: ApiEventDetail[]) {
  return ORDER_SEEDS.flatMap((o) => {
    const e = events.find((ev) => ev.slug === o.slug);
    if (!e) return [];
    const fee = Number(e.convenience_fee);
    const items = o.lines.map((l) => {
      const tt = e.ticket_types[l.tier];
      return { ticket_type: tt.id, name: tt.name, quantity: l.qty, unit_price: tt.price };
    });
    const qty = items.reduce((n, i) => n + i.quantity, 0);
    const ticketAmount = items.reduce((n, i) => n + Number(i.unit_price) * i.quantity, 0);
    const paidQty = items.filter((i) => Number(i.unit_price) > 0).reduce((n, i) => n + i.quantity, 0);
    const total = ticketAmount + fee * paidQty;
    let seat = 0;
    const tickets: ApiOrderTicket[] = items.flatMap((i) =>
      Array.from({ length: i.quantity }, () => {
        const pass = o.passes[seat] ?? "valid";
        seat += 1;
        // UUID-shaped like the real API, e.g. 10010001-0000-4000-8000-000000000001
        const n = Number(o.code.replace(/\D/g, "")) * 10_000 + seat;
        return {
          uuid: `${String(n).padStart(8, "0")}-0000-4000-8000-${String(seat).padStart(12, "0")}`,
          ticket_type: i.ticket_type,
          name: i.name,
          price: i.unit_price,
          status: pass === "scanned" ? "used" : pass === "refunded" || pass === "cancelled" ? "voided" : "active",
          pass_status: pass,
          checked_in: pass === "scanned",
        };
      }),
    );
    const hoursToStart = (Date.parse(e.start_at) - Date.now()) / 3_600_000;
    const list: ApiOrderListItem = {
      id: `order-${o.code}`,
      order_code: o.code,
      event: e.id,
      event_title: e.title,
      event_slug: e.slug,
      event_image: e.image,
      event_start_at: e.start_at,
      event_end_at: e.end_at,
      venue_name: e.venue.venue,
      city: e.venue.city,
      organizer_name: e.organizer.organization_name,
      quantity: qty,
      items,
      ticket_summary: items.map((i) => `${i.quantity}× ${i.name}`).join(", "),
      total_amount: total.toFixed(2),
      currency: "INR",
      status: o.status,
      created_at: istAt(o.createdDays, 14),
      refund_initiated_at: o.refundAmount ? istAt(o.createdDays + 2, 14) : null,
      refund_type: o.refundAmount ? "user_cancel" : null,
      refund_amount: o.refundAmount ? o.refundAmount.toFixed(2) : null,
    };
    const detail: ApiOrderDetail = {
      id: list.id,
      order_code: o.code,
      buyer_name: "Riya Shah",
      buyer_email: MOCK_USER.email,
      status: o.status,
      total_amount: list.total_amount,
      ticket_amount: ticketAmount.toFixed(2),
      convenience_fee: (fee * paidQty).toFixed(2),
      currency: "INR",
      event: e.id,
      event_details: {
        id: e.id,
        title: e.title,
        slug: e.slug,
        image: e.image,
        start_at: e.start_at,
        end_at: e.end_at,
        timezone: e.timezone,
        venue: e.venue,
      },
      items,
      tickets,
      can_cancel: o.status === "paid" && e.is_refundable && hoursToStart >= 24,
      is_order_refundable: e.is_refundable,
    };
    return [{ list, detail, ticketAmount, hoursToStart }];
  });
}

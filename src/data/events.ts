// Mock event catalogue shared by the home and events pages until the events API is wired in.

export type EventCategory =
  | "music"
  | "sports"
  | "navratri"
  | "comedy"
  | "food"
  | "workshop";

export type EventLocation = "ahmedabad" | "nearby" | "online";
export type EventFormat = "in-person" | "online";

export interface EventItem {
  id: string;
  category: EventCategory;
  title: string;
  venue: string;
  /** ISO timestamp with IST offset */
  startsAt: string;
  price: number;
  image: string;
  location: EventLocation;
  format: EventFormat;
}

export const CATEGORY_META: Record<
  EventCategory,
  { badge: string; label: string; emoji: string }
> = {
  music: { badge: "MUSIC", label: "Music & Concerts", emoji: "🎵" },
  sports: { badge: "SPORTS", label: "Sports & Fitness", emoji: "🏏" },
  navratri: { badge: "NAVRATRI", label: "Navratri Garba", emoji: "💃" },
  comedy: { badge: "COMEDY", label: "Standup Comedy", emoji: "🎤" },
  food: { badge: "FOOD", label: "Food & Drinks", emoji: "🍔" },
  workshop: { badge: "WORKSHOP", label: "Workshops & Talks", emoji: "🎨" },
};

/** What an event card needs; built from mock `EventItem`s or API events (`id` is the slug there). */
export interface EventCardData {
  id: string;
  /** One of `EventCategory`, or free text from the API */
  category: string;
  title: string;
  venue: string;
  startsAt: string;
  /** null = no ticket on sale yet */
  price: number | null;
  image: string;
  /** API events: UUID for the saved-events API; cards without it keep a local-only heart */
  uuid?: string;
  /** Past its end time: shown with an Ended badge and nothing to book */
  ended?: boolean;
}

/** Category meta for any category string; API categories are free text, so unknown ones get a generic badge. */
export function categoryMeta(category: string) {
  const known = CATEGORY_META[category.toLowerCase() as EventCategory];
  return known ?? { badge: category.toUpperCase() || "EVENT", label: category || "Event", emoji: "🎟️" };
}

export const LOCATION_LABELS: Record<EventLocation, string> = {
  ahmedabad: "Ahmedabad (In City)",
  nearby: "Nearby Cities (Gandhinagar)",
  online: "Online / Virtual",
};

const IMG = {
  cricket: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=800&auto=format&fit=crop",
  dj: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800&auto=format&fit=crop",
  concert: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop",
  stage: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=800&auto=format&fit=crop",
  food: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=800&auto=format&fit=crop",
  mic: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=800&auto=format&fit=crop",
  marathon: "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?q=80&w=800&auto=format&fit=crop",
  pottery: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=800&auto=format&fit=crop",
  crowd: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=800&auto=format&fit=crop",
  festival: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=800&auto=format&fit=crop",
  arena: "https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?q=80&w=800&auto=format&fit=crop",
};

type Template = Omit<EventItem, "id" | "startsAt"> & { startsAt: string };

const TEMPLATES: Template[] = [
  { category: "sports", title: "RR vs RCB - IPL 2026", venue: "Narendra Modi Stadium, Motera", startsAt: "2026-10-20T10:00:00+05:30", price: 1500, image: IMG.cricket, location: "ahmedabad", format: "in-person" },
  { category: "music", title: "Alan Walker - Walkerworld India Tour", venue: "GMDC Arena, Ahmedabad", startsAt: "2026-10-25T19:30:00+05:30", price: 2999, image: IMG.dj, location: "ahmedabad", format: "in-person" },
  { category: "navratri", title: "Navratri Grand Garba Mahotsav", venue: "Karnavati Club, SG Highway", startsAt: "2026-10-28T20:00:00+05:30", price: 799, image: IMG.concert, location: "ahmedabad", format: "in-person" },
  { category: "comedy", title: "Zakir Khan Live - Standup Special", venue: "Pandit Dindayal Auditorium, Bodakdev", startsAt: "2026-11-02T19:00:00+05:30", price: 499, image: IMG.stage, location: "ahmedabad", format: "in-person" },
  { category: "food", title: "Ahmedabad Gourmet Food Festival", venue: "Riverfront Event Centre, Sabarmati", startsAt: "2026-11-05T17:00:00+05:30", price: 299, image: IMG.food, location: "ahmedabad", format: "in-person" },
  { category: "workshop", title: "Creative UI/UX & Design Workshop", venue: "Ahmedabad University Amphitheatre", startsAt: "2026-11-08T11:00:00+05:30", price: 999, image: IMG.pottery, location: "ahmedabad", format: "in-person" },
  { category: "music", title: "Sunburn Arena ft. Martin Garrix", venue: "Sardar Patel Stadium, Navrangpura", startsAt: "2026-11-12T18:30:00+05:30", price: 1899, image: IMG.arena, location: "ahmedabad", format: "in-person" },
  { category: "navratri", title: "United Way Garba Celebration", venue: "University Ground, Gujarat University", startsAt: "2026-11-15T20:00:00+05:30", price: 599, image: IMG.festival, location: "ahmedabad", format: "in-person" },
  { category: "sports", title: "Gujarat Heritage Half Marathon", venue: "Sabarmati Riverfront Promenade", startsAt: "2026-11-20T06:00:00+05:30", price: 650, image: IMG.marathon, location: "ahmedabad", format: "in-person" },
  { category: "music", title: "Late Night Indie Acoustic Nights", venue: "Mahatma Mandir, Gandhinagar", startsAt: "2026-11-21T21:00:00+05:30", price: 399, image: IMG.mic, location: "nearby", format: "in-person" },
  { category: "workshop", title: "Startup Growth Masterclass (Live)", venue: "Online · Zoom", startsAt: "2026-11-24T16:00:00+05:30", price: 0, image: IMG.crowd, location: "online", format: "online" },
  { category: "comedy", title: "Open Mic Comedy Night", venue: "Infocity Club, Gandhinagar", startsAt: "2026-11-27T20:30:00+05:30", price: 349, image: IMG.stage, location: "nearby", format: "in-person" },
];

const CITY_EVENT_COUNT = 248;
const OTHER_EVENT_COUNT = 24;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Repeats templates in later weeks so pagination and filters have realistic volume. */
function expand(templates: Template[], count: number, idOffset: number): EventItem[] {
  return Array.from({ length: count }, (_, i) => {
    const t = templates[i % templates.length];
    const cycle = Math.floor(i / templates.length);
    const startsAt = new Date(new Date(t.startsAt).getTime() + cycle * 7 * DAY_MS);
    // Keep the IST wall-clock time by re-serialising with the +05:30 offset.
    const ist = new Date(startsAt.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 19);
    return { ...t, id: `evt-${idOffset + i + 1}`, startsAt: `${ist}+05:30` };
  });
}

const CITY_TEMPLATES = TEMPLATES.filter((t) => t.location === "ahmedabad");
const OTHER_TEMPLATES = TEMPLATES.filter((t) => t.location !== "ahmedabad");

/** Deterministic catalogue: 248 in-city events (as in the design) plus nearby/online ones. */
export const ALL_EVENTS: EventItem[] = [
  ...expand(CITY_TEMPLATES, CITY_EVENT_COUNT, 0),
  ...expand(OTHER_TEMPLATES, OTHER_EVENT_COUNT, CITY_EVENT_COUNT),
];

export interface FeaturedEvent {
  id: string;
  badge: { label: string; tone: "amber" | "brand" | "green" };
  kicker: string;
  title: string;
  startsAt: string;
  /** null = no ticket on sale yet */
  price: number | null;
  image: string;
}

export const FEATURED_EVENTS: FeaturedEvent[] = [
  { id: "evt-2", badge: { label: "Trending", tone: "amber" }, kicker: "Music • GMDC Arena", title: "Alan Walker - Walkerworld India Tour", startsAt: "2026-10-25T19:30:00+05:30", price: 2999, image: IMG.arena },
  { id: "evt-1", badge: { label: "Selling Fast", tone: "brand" }, kicker: "Sports • Narendra Modi Stadium", title: "RR vs RCB - TATA IPL 2026", startsAt: "2026-10-20T10:00:00+05:30", price: 1500, image: IMG.cricket },
  { id: "evt-3", badge: { label: "Early Bird", tone: "green" }, kicker: "Navratri • Karnavati Club", title: "Navratri Maha Rasotsav 2026", startsAt: "2026-10-28T20:00:00+05:30", price: 799, image: IMG.festival },
  { id: "evt-7", badge: { label: "Trending", tone: "amber" }, kicker: "Music • Sardar Patel Stadium", title: "Sunburn Arena ft. Martin Garrix", startsAt: "2026-11-12T18:30:00+05:30", price: 1899, image: IMG.dj },
  { id: "evt-4", badge: { label: "Selling Fast", tone: "brand" }, kicker: "Comedy • Bodakdev", title: "Zakir Khan Live - Standup Special", startsAt: "2026-11-02T19:00:00+05:30", price: 499, image: IMG.stage },
];

// Formatting is pinned to IST so server and client render identical strings.
const TZ = "Asia/Kolkata";
const fmtParts = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...opts }).formatToParts(new Date(iso));
const part = (parts: Intl.DateTimeFormatPart[], type: string) =>
  parts.find((p) => p.type === type)?.value ?? "";

/** "OCT 20, 2026, TUE" */
export function formatCardDate(iso: string) {
  const p = fmtParts(iso, { year: "numeric", month: "short", day: "2-digit", weekday: "short" });
  return `${part(p, "month")} ${part(p, "day")}, ${part(p, "year")}, ${part(p, "weekday")}`.toUpperCase();
}

/** "10:00 AM" */
export function formatCardTime(iso: string) {
  const p = fmtParts(iso, { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${part(p, "hour")}:${part(p, "minute")} ${part(p, "dayPeriod").toUpperCase()}`;
}

/** "Sat, Oct 25, 2026 • 07:30 PM" */
export function formatLongDate(iso: string) {
  const p = fmtParts(iso, { year: "numeric", month: "short", day: "2-digit", weekday: "short" });
  return `${part(p, "weekday")}, ${part(p, "month")} ${part(p, "day")}, ${part(p, "year")} • ${formatCardTime(iso)}`;
}

export function formatPrice(price: number) {
  return price === 0 ? "Free" : `₹${price.toLocaleString("en-IN")}`;
}

/** Card price: API events with no active ticket have no price yet. */
export function formatFromPrice(price: number | null) {
  return price === null ? "Coming soon" : formatPrice(price);
}

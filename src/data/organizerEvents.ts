// Event Management sample data. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`),
// so only these rows can be filtered or exported.

export type EventCategory = "Cultural & Folk" | "Music Concert" | "EDM Festival" | "Standup Comedy" | "Food & Drink" | "Sports" | "Tech Conference";
export type CatalogStatus = "published" | "draft" | "suspended" | "cancelled";
export type EventThumb = "comedy" | "tech" | "art";

const photo = (id: string) => `https://images.unsplash.com/${id}?q=80&w=120&auto=format&fit=crop`;

export interface CatalogEvent {
  id: string;
  name: string;
  tagline: string;
  /** Photo URL, or an icon for events without one */
  image?: string;
  thumb?: EventThumb;
  organizer: string;
  organizerNote: string;
  category: string;
  date: string;
  dateNote: string;
  year: number;
  venue: string;
  location: string;
  city: string;
  sold: number;
  capacity: number;
  /** Tickets refunded, for cancelled events */
  refunded?: number;
  status: CatalogStatus;
}

export const EVENT_KPIS = {
  total: 3420,
  liveDelta: 284,
  hubs: 18,
  published: 2890,
  publishedPercent: 84.5,
  draft: 382,
  draftPercent: 11.2,
  cancelled: 148,
  cancelledPercent: 4.3,
  pendingReview: 14,
};

export const CATALOG_EVENTS: CatalogEvent[] = [
  { id: "EVT-88201", name: "Suvarn Navratri Premium Dandiya", tagline: "Tier-1 Mega Event", image: photo("photo-1585699324551-f6c309eedeca"), organizer: "United Way Baroda", organizerNote: "Enterprise Partner", category: "Cultural & Folk", date: "12–21 Oct 2026", dateNote: "9 Sessions • 08:00 PM", year: 2026, venue: "Navlakhi Ground", location: "Vadodara, Gujarat", city: "Vadodara", sold: 28450, capacity: 30000, status: "published" },
  { id: "EVT-74192", name: "Ahmedabad Indie Nights", tagline: "Arena Concert", image: photo("photo-1514525253161-7a46d19cd819"), organizer: "TM Live Global", organizerNote: "Authorized Promoter", category: "Music Concert", date: "24 Oct 2026", dateNote: "07:00 PM • Single Gig", year: 2026, venue: "Narendra Modi Stadium", location: "Ahmedabad, Gujarat", city: "Ahmedabad", sold: 54200, capacity: 60000, status: "published" },
  { id: "EVT-65011", name: "Sunburn Live Arena Gujarat", tagline: "Music Festival", image: photo("photo-1470225620780-dba8ba36b745"), organizer: "SpaceBound Ent", organizerNote: "VIP Partner", category: "EDM Festival", date: "08 Nov 2026", dateNote: "04:00 PM • 8hr Set", year: 2026, venue: "Jio World Garden", location: "BKC, Mumbai", city: "Mumbai", sold: 11200, capacity: 12000, status: "published" },
  { id: "EVT-53902", name: "Urban Standup Comedy Special", tagline: "Comedy Special", thumb: "comedy", organizer: "OML Entertainment", organizerNote: "Agency Roster", category: "Standup Comedy", date: "15 Dec 2026", dateNote: "06:00 & 09:00 PM", year: 2026, venue: "Riverfront Amphitheatre", location: "Ahmedabad, Gujarat", city: "Ahmedabad", sold: 0, capacity: 1800, status: "draft" },
  { id: "EVT-41004", name: "Gujarat Food & Wine Carnival", tagline: "Permit Revoked", organizer: "Culinary Crafters", organizerNote: "Unverified Staging", category: "Food & Drink", date: "18 Nov 2026", dateNote: "3-Day Expo", year: 2026, venue: "GMDC Ground", location: "Ahmedabad, Gujarat", city: "Ahmedabad", sold: 1420, capacity: 1420, refunded: 1420, status: "cancelled" },
  { id: "EVT-39918", name: "Apex T20 Premier Cup", tagline: "Live Sports", image: photo("photo-1540747913346-19e32dc3e97e"), organizer: "Gujarat Cricket Board", organizerNote: "Official Body", category: "Sports", date: "02 Dec 2026", dateNote: "07:30 PM Kickoff", year: 2026, venue: "Narendra Modi Stadium", location: "Ahmedabad, Gujarat", city: "Ahmedabad", sold: 88000, capacity: 95000, status: "published" },
  { id: "EVT-28441", name: "TechSparks Ahmedabad Summit", tagline: "Keynotes & Expo", thumb: "tech", organizer: "TechConnect Guild", organizerNote: "Developer Network", category: "Tech Conference", date: "19–20 Jan 2027", dateNote: "09:00 AM – 06:00 PM", year: 2027, venue: "Mahatma Mandir", location: "Gandhinagar, Gujarat", city: "Gandhinagar", sold: 2100, capacity: 3000, status: "published" },
  { id: "EVT-19033", name: "Echoes of Soul Classical Concert", tagline: "Art Showcase", thumb: "art", organizer: "Kala Sangam Trust", organizerNote: "Heritage Partner", category: "Cultural & Folk", date: "05–10 Feb 2027", dateNote: "10:00 AM – 08:00 PM", year: 2027, venue: "Sanskar Kendra", location: "Ahmedabad, Gujarat", city: "Ahmedabad", sold: 3200, capacity: 5000, status: "published" },
];

/** The design's worked example for the cancellation panel. */
export const CANCEL_PREVIEW = {
  ticketHolders: 54200,
  target: "EVT-74192 • Arijit Singh Symphony Live World Tour",
  organizer: "TM Live Global (Authorized Promoter)",
  escrow: "₹18,45,20,000 (100% covered under TixOZA Escrow Guarantee)",
};

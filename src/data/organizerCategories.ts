// Category Management sample data. There are no admin APIs yet (docs/API_INTEGRATION_PLAN.md: `admins/*`).

export type CategoryStatus = "active" | "inactive";
export type CategoryIcon = "music" | "comedy" | "workshops" | "food" | "nightlife" | "business";

export interface EventCategoryRow {
  name: string;
  slug: string;
  icon: CategoryIcon;
  description: string;
  events: number;
  status: CategoryStatus;
}

/** Size of the whole sample list; the rows below are its first page. */
export const CATEGORY_TOTAL = 18;
export const CATEGORIES_PER_PAGE = 6;

export const EVENT_CATEGORIES: EventCategoryRow[] = [
  { name: "Music", slug: "music", icon: "music", description: "Live concerts, acoustic sessions, music festivals, and classical performances.", events: 1248, status: "active" },
  { name: "Comedy", slug: "comedy", icon: "comedy", description: "Standup specials, improv comedy, open mics, and tour showcases.", events: 486, status: "active" },
  { name: "Workshops", slug: "workshops", icon: "workshops", description: "Hands-on creative masterclasses, pottery, tech bootcamps, and culinary workshops.", events: 312, status: "active" },
  { name: "Food & Drink", slug: "food-drink", icon: "food", description: "Culinary popups, food festivals, chef tastings, and brewery tours.", events: 284, status: "active" },
  { name: "Nightlife", slug: "nightlife", icon: "nightlife", description: "Club nights, DJ events, sundowners, and rooftop social experiences.", events: 512, status: "active" },
  { name: "Business & Networking", slug: "business", icon: "business", description: "Tech summits, industry conferences, founder meetups, and investor expos.", events: 195, status: "inactive" },
];

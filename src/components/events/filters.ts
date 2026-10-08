import type { EventCategory, EventFormat, EventItem, EventLocation } from "@/data/events";

export type DatePreset = "today" | "tomorrow" | "weekend" | "month" | "custom";
export type SortKey = "recommended" | "date" | "price-asc" | "price-desc";

export const PRICE_MAX = 5000;

export interface EventFilters {
  category: EventCategory | "all";
  date: DatePreset | null;
  /** yyyy-mm-dd, used when date === "custom" */
  customDate: string;
  location: EventLocation;
  maxPrice: number;
  formats: EventFormat[];
}

export const DEFAULT_FILTERS: EventFilters = {
  category: "all",
  date: null,
  customDate: "",
  location: "ahmedabad",
  maxPrice: PRICE_MAX,
  formats: ["in-person", "online"],
};

export const DATE_LABELS: Record<Exclude<DatePreset, "custom">, string> = {
  today: "Today",
  tomorrow: "Tomorrow",
  weekend: "This Weekend",
  month: "This Month",
};

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "date", label: "Date: Upcoming" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Day number in IST, so "today" means the Ahmedabad calendar day regardless of device timezone. */
const istDay = (ms: number) => Math.floor((ms + IST_OFFSET_MS) / DAY_MS);

function matchesDate(event: EventItem, filters: EventFilters, now: number) {
  if (!filters.date) return true;
  const day = istDay(new Date(event.startsAt).getTime());
  const today = istDay(now);
  switch (filters.date) {
    case "today":
      return day === today;
    case "tomorrow":
      return day === today + 1;
    case "weekend": {
      // Epoch day 0 was a Thursday, so (day + 4) % 7 gives 0 = Sunday ... 6 = Saturday.
      const weekday = (today + 4) % 7;
      const saturday = today + ((6 - weekday + 7) % 7);
      const start = weekday === 0 ? today - 1 : saturday;
      return day >= start && day <= start + 1;
    }
    case "month": {
      const toYm = (d: number) => new Date(d * DAY_MS).toISOString().slice(0, 7);
      return day >= today && toYm(day) === toYm(today);
    }
    case "custom":
      return !filters.customDate || istDay(Date.parse(`${filters.customDate}T00:00:00+05:30`)) === day;
  }
}

export function applyFilters(events: EventItem[], filters: EventFilters, sort: SortKey, now = Date.now()) {
  const result = events.filter(
    (e) =>
      (filters.category === "all" || e.category === filters.category) &&
      e.location === filters.location &&
      e.price <= filters.maxPrice &&
      filters.formats.includes(e.format) &&
      matchesDate(e, filters, now)
  );

  switch (sort) {
    case "date":
      return [...result].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    case "price-asc":
      return [...result].sort((a, b) => a.price - b.price);
    case "price-desc":
      return [...result].sort((a, b) => b.price - a.price);
    default:
      return result;
  }
}

/** Number of filters that differ from the defaults (location always counts as the city chip). */
export function countActiveFilters(filters: EventFilters) {
  return (
    1 +
    (filters.category !== "all" ? 1 : 0) +
    (filters.date ? 1 : 0) +
    (filters.maxPrice < PRICE_MAX ? 1 : 0) +
    (filters.formats.length !== DEFAULT_FILTERS.formats.length ? 1 : 0)
  );
}

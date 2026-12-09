import type { EventListParams } from "@/lib/api/types";
import { EVENT_CATEGORIES } from "@/lib/validation";

export type DatePreset = "today" | "tomorrow" | "weekend" | "month" | "custom";
export type SortKey = "recommended" | "date" | "price-asc" | "price-desc";

/** Slider ceiling until events/meta answers. */
export const DEFAULT_PRICE_CAP = 5000;

/** Filter choices from events/meta; categories and cities are free text set by organizers. */
export interface EventFacets {
  categories: string[];
  cities: string[];
  priceCap: number;
}

export const EMPTY_FACETS: EventFacets = { categories: [], cities: [], priceCap: DEFAULT_PRICE_CAP };

export interface CategoryOption {
  /** Sent to the API (it matches the exact name, ignoring case) */
  value: string;
  /** Shown to the visitor */
  label: string;
}

/**
 * Category choices: every category from the organizer form, in its order, then any other category real events use
 * (typed under "Others"). The API matches names exactly, so a listed category that an events/meta name starts
 * ("Food" for "Food & Drink") filters by that name, or older events would never show up.
 */
export function categoryOptions(live: string[]): CategoryOption[] {
  const names = [...new Set(live.map((c) => c.trim()).filter(Boolean))];
  const used = new Set<string>();
  const fixed = EVENT_CATEGORIES.map((label) => {
    const match =
      names.find((n) => n.toLowerCase() === label.toLowerCase()) ??
      names.find((n) => !used.has(n) && label.toLowerCase().startsWith(n.toLowerCase()));
    if (match) used.add(match);
    return { value: match ?? label, label };
  });
  const extras = names.filter((n) => !used.has(n)).map((n) => ({ value: n, label: n }));
  return [...fixed, ...extras];
}

/** Display name for a category value ("Food" → "Food & Drink"); unknown values show as they are. */
export function categoryLabel(value: string, live: string[]) {
  return categoryOptions(live).find((o) => o.value.toLowerCase() === value.toLowerCase())?.label ?? value;
}

export interface EventFilters {
  category: string;
  date: DatePreset | null;
  /** yyyy-mm-dd, used when date === "custom" */
  customDate: string;
  /** A city from events/meta, or "all" */
  location: string;
  /** null = no lower price limit */
  minPrice: number | null;
  /** null = no upper price limit */
  maxPrice: number | null;
}

export const DEFAULT_FILTERS: EventFilters = {
  category: "all",
  date: null,
  customDate: "",
  location: "all",
  minPrice: null,
  maxPrice: null,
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

const SORT_ORDERING: Record<SortKey, EventListParams["ordering"]> = {
  recommended: undefined,
  date: "start_at",
  "price-asc": "min_price",
  "price-desc": "-min_price",
};

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Day number in IST, so "today" means the Indian calendar day regardless of device timezone. */
const istDay = (ms: number) => Math.floor((ms + IST_OFFSET_MS) / DAY_MS);
const toIso = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** [date_from, date_to) as yyyy-mm-dd; the API's date_to is exclusive. */
function dateRange(filters: EventFilters, now: number): [string, string] | null {
  const today = istDay(now);
  switch (filters.date) {
    case null:
      return null;
    case "today":
      return [toIso(today), toIso(today + 1)];
    case "tomorrow":
      return [toIso(today + 1), toIso(today + 2)];
    case "weekend": {
      // Epoch day 0 was a Thursday, so (day + 4) % 7 gives 0 = Sunday ... 6 = Saturday.
      const weekday = (today + 4) % 7;
      const start = weekday === 0 ? today - 1 : today + ((6 - weekday + 7) % 7);
      return [toIso(Math.max(start, today)), toIso(start + 2)];
    }
    case "month": {
      const d = new Date(today * DAY_MS);
      const nextMonth = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / DAY_MS;
      return [toIso(today), toIso(nextMonth)];
    }
    case "custom": {
      if (!filters.customDate) return null;
      const day = istDay(Date.parse(`${filters.customDate}T00:00:00+05:30`));
      return [toIso(day), toIso(day + 1)];
    }
  }
}

export function toListParams(filters: EventFilters, sort: SortKey, now = Date.now()): EventListParams {
  const range = dateRange(filters, now);
  return {
    category: filters.category === "all" ? undefined : filters.category,
    location: filters.location === "all" ? undefined : filters.location,
    price_min: filters.minPrice ?? undefined,
    price_max: filters.maxPrice ?? undefined,
    date_from: range?.[0],
    date_to: range?.[1],
    ordering: SORT_ORDERING[sort],
  };
}

/**
 * The API can't filter on end_at, so a single list could bury upcoming events behind ended ones. Splitting at today gives
 * two lists that never overlap; the caller then puts each event in its section by end_at.
 */
export function splitAtToday(params: EventListParams, now = Date.now()) {
  const today = toIso(istDay(now));
  const { date_from: from, date_to: to } = params;
  return {
    fromToday: to && to <= today ? null : { ...params, date_from: from && from > today ? from : today },
    beforeToday: from && from >= today ? null : { ...params, date_to: to && to < today ? to : today, ordering: "-start_at" as const },
  };
}

/** Chip text for a price range: "₹500 – ₹1,500", "₹500+" or "Up to ₹1,500". */
export function priceLabel(min: number | null, max: number | null) {
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  if (min !== null && max !== null) return `${inr(min)} – ${inr(max)}`;
  if (min !== null) return `${inr(min)}+`;
  return max !== null ? `Up to ${inr(max)}` : "";
}

/** Number of filters that differ from the defaults. */
export function countActiveFilters(filters: EventFilters) {
  return (
    (filters.location !== "all" ? 1 : 0) +
    (filters.category !== "all" ? 1 : 0) +
    (filters.date ? 1 : 0) +
    (filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0)
  );
}

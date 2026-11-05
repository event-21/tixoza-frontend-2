// Platform-wide public endpoints. See docs/API_PAGE_PLAN.md §A1.
import { checked, supportSchema } from "@/lib/validation";
import { apiFetch, seg } from "./client";
import type { ApiEventCard, ApiOrganizerSummary, CursorPage } from "./types";

const REVALIDATE = 300;

/** Organizer fee tier: `percentage` of the ticket price for prices in [min_amount, max_amount] (null = no cap). */
export interface PlatformFeeTier {
  id: string;
  min_amount: number;
  max_amount: number | null;
  percentage: string;
}

/** Sorted by price band; the API returns them unordered. */
export const getPlatformFeeTiers = () =>
  apiFetch<PlatformFeeTier[]>("public/v1/platform-rules/", { revalidate: REVALIDATE }).then((tiers) =>
    [...tiers].sort((a, b) => a.min_amount - b.min_amount),
  );

export interface PlatformStats {
  total_organizers: number;
  total_events: number;
  total_tickets_sold: number;
  total_visits: number;
}

export const getPlatformStats = () => apiFetch<PlatformStats>("public/v1/stats/", { revalidate: REVALIDATE });

export interface Faq {
  id?: string | number;
  question: string;
  answer: string;
  category?: string;
}

export const getFaqs = () => apiFetch<Faq[]>("public/v1/faqs/", { revalidate: REVALIDATE });

export interface SupportRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
}

/** Sends the Bearer token when signed in; the route also works for guests. */
export const submitSupportRequest = (input: SupportRequest) =>
  apiFetch<Record<string, unknown>>("public/v1/support/", { method: "POST", auth: "optional", body: checked(supportSchema, input) });

export interface EventsMeta {
  price_min: number;
  price_max: number;
  cities: string[];
  city_counts: { city: string; count: number }[];
  venues: string[];
  categories: string[];
  tags: string[];
}

export const getEventsMeta = () => apiFetch<EventsMeta>("public/v1/events/meta/", { revalidate: REVALIDATE });

export interface FeaturedParams {
  city?: string;
  lat?: number;
  lng?: number;
  radius_km?: number;
  limit?: number;
}

export const getFeaturedEvents = (params: FeaturedParams = {}) =>
  apiFetch<{ source: "featured" | "top_selling"; results: (ApiEventCard & { distance_km?: number })[] }>("public/v1/events/featured/", {
    query: { ...params },
    auth: "optional",
  });

const VISITOR_KEY = "tixoza-visitor";

/** Anonymous per-browser id for unique-visitor counts; holds nothing personal. Best effort: analytics must never break a page. */
export async function trackEventVisit(slug: string) {
  try {
    let visitor = window.localStorage.getItem(VISITOR_KEY);
    if (!visitor) {
      visitor = crypto.randomUUID();
      window.localStorage.setItem(VISITOR_KEY, visitor);
    }
    await apiFetch(`public/v1/events/${seg(slug)}/track-visit/`, { method: "POST", body: { visitor_id: visitor } });
  } catch {
    // Ignored on purpose.
  }
}

export const listPublicOrganizers = (cursor?: string) =>
  apiFetch<CursorPage<ApiOrganizerSummary>>(cursor ?? "public/v1/organizers/", { revalidate: REVALIDATE });

export const getPublicOrganizer = (slug: string) =>
  apiFetch<ApiOrganizerSummary & { events: ApiEventCard[] }>(`public/v1/organizers/${seg(slug)}/`, { revalidate: 60 });

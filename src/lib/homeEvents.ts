// What the home page shows, for the server render (all cities) and the browser (selected city).
import { getEvent, hasEnded, listEvents, listTrending, toEventCard } from "@/lib/api/events";
import { getFeaturedEvents } from "@/lib/api/platform";
import type { ApiEventCard } from "@/lib/api/types";
import type { EventCardData } from "@/data/events";

/** yyyy-mm-dd in India, for the API's date_from */
const todayIst = (now: number) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** A failed section shouldn't take the whole home page down. */
const orEmpty = (p: Promise<ApiEventCard[]>) => p.catch(() => [] as ApiEventCard[]);

export interface HomeEvents {
  hero: EventCardData[];
  loved: EventCardData[];
  featured: EventCardData | null;
  /** Unique visitors of the featured event's page ("People Interested"); null when unknown. */
  featuredInterest: number | null;
  trending: EventCardData[];
}

export async function loadHomeEvents(city?: string, now = Date.now()): Promise<HomeEvents> {
  const live = (list: ApiEventCard[]) => list.filter((e) => !hasEnded(e.end_at, now));
  const [upcoming, trending, featured] = await Promise.all([
    // The list API also returns events that have already ended, so end_at gets the last word.
    orEmpty(listEvents({ status: "upcoming", ordering: "start_at", date_from: todayIst(now), location: city, page_size: 8 }).then((r) => live(r.results))),
    orEmpty(listTrending(city, 8).then((r) => live(r.results))),
    orEmpty(getFeaturedEvents({ city, limit: 10 }).then((r) => live(r.results))),
  ]);

  // Trending is empty until visits and sales come in.
  const current = trending.length ? trending : upcoming;
  // Nothing current: recent events instead of an empty shelf. Their cards say Ended.
  const recent = current.length ? [] : await orEmpty(listEvents({ ordering: "-start_at", location: city, page_size: 8 }).then((r) => r.results));

  // Only the detail endpoint carries the visitor count.
  const featuredDetail = featured[0] ? await getEvent(featured[0].slug).catch(() => null) : null;

  const banners = new Map([...featured, ...upcoming, ...trending].map((e) => [e.id, e]));
  return {
    hero: [...banners.values()].slice(0, 5).map(toEventCard),
    loved: (current.length ? current : recent).map(toEventCard),
    featured: featured[0] ? toEventCard(featured[0]) : null,
    featuredInterest: featuredDetail?.unique_visitors ?? null,
    trending: current.slice(0, 4).map(toEventCard),
  };
}

// Public events API + adapters to the card/detail shapes the UI already renders.
import { categoryMeta, formatPrice, type EventCardData, type FeaturedEvent } from "@/data/events";
import { formatTime, getEventDetail, type EventDetail, type EventHighlight, type TicketTier } from "@/data/eventDetails";
import { ApiError, apiFetch } from "./client";
import type { ApiEventCard, ApiEventDetail, CursorPage, EventListParams } from "./types";

/** Public lists are cached on the server for a minute; the backend caches them for 2–5 min too. */
const REVALIDATE = 60;

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?q=80&w=1200&auto=format&fit=crop";

export const listEvents = (params: EventListParams = {}) =>
  apiFetch<CursorPage<ApiEventCard>>("public/v1/events/", { query: { ...params }, revalidate: REVALIDATE });

/** Follows a `next` cursor link from a previous page. */
export const listEventsPage = (url: string) => apiFetch<CursorPage<ApiEventCard>>(url);

export const listTrending = (city?: string) =>
  apiFetch<{ results: ApiEventCard[] }>("public/v1/events/trending/", { query: { city }, revalidate: REVALIDATE });

export const listRelated = (slug: string) =>
  apiFetch<{ results: ApiEventCard[] }>(`public/v1/events/${encodeURIComponent(slug)}/related/`, { revalidate: REVALIDATE });

/** null when the event doesn't exist or isn't published (404). */
export async function getEvent(slug: string) {
  try {
    return await apiFetch<ApiEventDetail>(`public/v1/events/${encodeURIComponent(slug)}/`, { revalidate: REVALIDATE });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** Mock records first (tickets/checkout demo still point at them), then the API by slug. */
export async function resolveEventDetail(idOrSlug: string | undefined) {
  if (!idOrSlug) return null;
  const mock = getEventDetail(idOrSlug);
  if (mock) return mock;
  const event = await getEvent(idOrSlug);
  return event ? toEventDetail(event) : null;
}

/* ------------------------------------------------------------------ */
/* Adapters                                                            */
/* ------------------------------------------------------------------ */

const money = (value: string | number | null | undefined) => Number(value ?? 0) || 0;
/** Organizers fill "None" when a list doesn't apply. */
const realItems = (items: string[] | undefined) => (items ?? []).filter((s) => s.trim() && s.trim().toLowerCase() !== "none");

export function toEventCard(e: ApiEventCard): EventCardData {
  return {
    id: e.slug,
    category: e.category,
    title: e.title,
    venue: [...new Set([e.venue.venue, e.venue.city].filter(Boolean))].join(", "),
    startsAt: e.start_at,
    price: e.price,
    image: e.image ?? PLACEHOLDER_IMAGE,
    uuid: e.id,
  };
}

export function toFeaturedEvent(e: ApiEventCard): FeaturedEvent {
  return {
    id: e.slug,
    badge: { label: "Featured", tone: "brand" },
    kicker: `${categoryMeta(e.category).label} • ${e.venue.venue || e.venue.city}`,
    title: e.title,
    startsAt: e.start_at,
    price: e.price ?? 0,
    image: e.image ?? PLACEHOLDER_IMAGE,
  };
}

const HIGHLIGHT_ICONS: EventHighlight["icon"][] = ["ticket", "users", "mic", "trophy", "music", "calendar", "dining", "snowflake"];

function refundPolicy(e: ApiEventDetail) {
  if (!e.is_refundable) return "Tickets for this event are non-refundable.";
  return (
    "You can cancel the whole order up to 24 hours before the event starts. Refund: 100% more than 48 hours before, " +
    "75% between 36–48 hours, 50% between 24–36 hours. The convenience fee is not refunded."
  );
}

export function toEventDetail(e: ApiEventDetail, now = Date.now()): EventDetail {
  const fee = money(e.convenience_fee);
  const isPast = Date.parse(e.end_at) < now;
  const availability = new Map(e.availability?.by_type.map((a) => [a.ticket_type_id, a]));

  const tiers: TicketTier[] = e.ticket_types.map((t) => {
    const stock = availability.get(t.id);
    const remaining = stock?.available;
    let unavailableReason: string | undefined;
    if (isPast) unavailableReason = "Event ended";
    else if (!t.is_active) unavailableReason = "Not on sale";
    else if (t.sales_start && Date.parse(t.sales_start) > now) unavailableReason = "Sales not started";
    else if (t.sales_end && Date.parse(t.sales_end) <= now) unavailableReason = "Sales closed";
    else if (remaining !== undefined && remaining <= 0) unavailableReason = "Sold out";
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      price: money(t.price),
      area: t.name,
      remaining,
      maxPerOrder: t.max_per_order,
      unavailableReason,
    };
  });

  const totals = e.availability?.totals;
  const sellingFast = !!totals && totals.available > 0 && totals.available / Math.max(totals.capacity, 1) <= 0.2;
  const salesEnds = e.ticket_types.map((t) => t.sales_end).filter((d): d is string => !!d);
  const salesCloseAt = salesEnds.length ? salesEnds.reduce((a, b) => (Date.parse(a) > Date.parse(b) ? a : b)) : e.start_at;
  const facilities = realItems(e.facilities);
  const name = e.organizer?.organization_name || "Organizer";
  const meta = categoryMeta(e.category);
  const { latitude, longitude } = e.venue;

  return {
    id: e.slug,
    title: e.title,
    category: e.category,
    image: e.image ?? e.attachments?.[0]?.file ?? PLACEHOLDER_IMAGE,
    heroTags: {
      live: isPast ? "Event Ended" : "Bookings Open",
      feature: meta.label,
      partner: "Official Ticketing Partner",
    },
    startsAt: e.start_at,
    endsAt: e.end_at,
    scheduleNote: `${formatTime(e.start_at)} – ${formatTime(e.end_at)} IST`,
    city: [e.venue.city, e.venue.country].filter(Boolean).join(", "),
    venue: {
      name: e.venue.venue || e.venue.city,
      address: e.venue.address,
      spot: e.venue.venue || e.venue.city,
      spotNote: e.venue.address,
      tags: [e.venue.city, e.is_refundable ? "Refundable" : "Non-refundable"],
      ...(latitude !== null && longitude !== null && { coords: [latitude, longitude] as [number, number] }),
    },
    organizer: {
      name,
      initial: name.charAt(0).toUpperCase(),
      bio: e.organizer?.short_bio ?? "",
      verified: !!e.organizer?.is_verified,
      slug: e.organizer?.slug,
    },
    about: e.description.split(/\n+/).map((p) => p.trim()).filter(Boolean),
    highlights: realItems(e.highlights).map((title, i) => ({
      icon: HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length],
      title,
      subtitle: "",
    })),
    tiers,
    sellingFast,
    salesCloseAt,
    policies: [
      ...e.policies,
      { title: "Refund Policy", body: refundPolicy(e) },
      ...(fee > 0 ? [{ title: "Convenience Fee", body: `A convenience fee of ${formatPrice(fee)} applies to each paid ticket. No GST is charged.` }] : []),
      ...(facilities.length ? [{ title: "Facilities", body: facilities.join(" • ") }] : []),
    ],
    convenienceFee: fee,
    isPast,
  };
}

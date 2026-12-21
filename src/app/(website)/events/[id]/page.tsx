import React, { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetailView } from "@/components/event-detail/EventDetailView";
import { getEvent, listRelated, toEventCard, toEventDetail } from "@/lib/api/events";

/** One request per page view: metadata and the page share it (apiFetch's timeout signal opts out of Next's fetch dedupe). */
const loadEvent = cache(getEvent);

/** `id` is the API slug. */
interface EventPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { id } = await params;
  const raw = await loadEvent(id);
  if (!raw) return { title: "Event not found | TixOza" };
  const event = toEventDetail(raw);
  return {
    title: `${event.title} | TixOza`,
    description: event.about[0],
    openGraph: { images: [event.image] },
  };
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { id } = await params;
  const raw = await loadEvent(id);
  if (!raw) notFound();

  const related = await listRelated(id)
    .then((r) => r.results.map(toEventCard))
    .catch(() => []);

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <EventDetailView event={toEventDetail(raw)} related={related} reviewsFor={raw.id} />
    </div>
  );
}

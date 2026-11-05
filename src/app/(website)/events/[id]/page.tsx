import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetailView } from "@/components/event-detail/EventDetailView";
import { getEvent, listRelated, resolveEventDetail, toEventCard, toEventDetail } from "@/lib/api/events";

/** `id` is the API slug. */
interface EventPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { id } = await params;
  const event = await resolveEventDetail(id);
  if (!event) return { title: "Event not found | TixOza" };
  return {
    title: `${event.title} | TixOza`,
    description: event.about[0],
    openGraph: { images: [event.image] },
  };
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { id } = await params;
  const raw = await getEvent(id);
  if (!raw) notFound();

  const related = await listRelated(id)
    .then((r) => r.results.map(toEventCard))
    .catch(() => []);

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <EventDetailView event={toEventDetail(raw)} related={related} reviewsFor={raw.id} />
    </div>
  );
}

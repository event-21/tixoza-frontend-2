import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetailView } from "@/components/event-detail/EventDetailView";
import { getEventDetail } from "@/data/eventDetails";

interface EventPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const { id } = await params;
  const event = getEventDetail(id);
  if (!event) return { title: "Event not found | TixOza" };
  return {
    title: `${event.title} | TixOza`,
    description: event.about[0],
  };
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { id } = await params;
  const event = getEventDetail(id);
  if (!event) notFound();

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <EventDetailView event={event} />
    </div>
  );
}

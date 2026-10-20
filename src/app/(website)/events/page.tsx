import React from "react";
import type { Metadata } from "next";
import { EventsHero } from "@/components/events/EventsHero";
import { FeaturedEvents } from "@/components/events/FeaturedEvents";
import { EventsListing } from "@/components/events/EventsListing";
import { listEvents, toFeaturedEvent } from "@/lib/api/events";

export const metadata: Metadata = {
  title: "Events | TixOza",
  description:
    "Discover concerts, sports, comedy, workshops, festivals and experiences happening around you.",
};

export default async function EventsPage() {
  const featured = await listEvents({ is_featured: true, ordering: "start_at", page_size: 10 })
    .then((r) => r.results.map(toFeaturedEvent))
    .catch(() => []);

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-10 xl:pt-14 pb-10 xl:pb-[60px]">
        <EventsHero city="India" />
        <FeaturedEvents events={featured} />
        <EventsListing />
      </div>
    </div>
  );
}

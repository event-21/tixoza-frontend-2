import React from "react";
import type { Metadata } from "next";
import { EventsHero } from "@/components/events/EventsHero";
import { FeaturedEvents } from "@/components/events/FeaturedEvents";
import { EventsListing } from "@/components/events/EventsListing";
import { ALL_EVENTS } from "@/data/events";

export const metadata: Metadata = {
  title: "Events in Ahmedabad | TixOza",
  description:
    "Discover concerts, sports, comedy, workshops, festivals and experiences happening in Ahmedabad.",
};

export default function EventsPage() {
  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-10 xl:pt-14 pb-10 xl:pb-[60px]">
        <EventsHero
          city="Ahmedabad"
          totalEvents={ALL_EVENTS.filter((e) => e.location === "ahmedabad").length}
        />
        <FeaturedEvents />
        <EventsListing />
      </div>
    </div>
  );
}

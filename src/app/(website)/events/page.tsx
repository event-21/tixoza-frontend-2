import React from "react";
import type { Metadata } from "next";
import { EventsHero } from "@/components/events/EventsHero";
import { FeaturedEvents } from "@/components/events/FeaturedEvents";
import { EventsListing } from "@/components/events/EventsListing";
import { hasEnded, toFeaturedEvent } from "@/lib/api/events";
import { getFeaturedEvents } from "@/lib/api/platform";

export const metadata: Metadata = {
  title: "Events | TixOza",
  description:
    "Discover concerts, sports, comedy, workshops, festivals and experiences happening around you.",
};

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const search = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  // With nothing featured the API falls back to its top sellers, so those aren't labelled "Featured".
  const featured = await getFeaturedEvents({ limit: 10 })
    .then((r) =>
      r.results.filter((e) => !hasEnded(e.end_at)).map(toFeaturedEvent).map((e) => (r.source === "top_selling" ? { ...e, badge: { label: "Top Selling", tone: "amber" as const } } : e)),
    )
    .catch(() => []);

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-10 xl:pt-14 pb-10 xl:pb-[60px]">
        <EventsHero city="India" />
        <FeaturedEvents events={featured} />
        <EventsListing search={search} />
      </div>
    </div>
  );
}

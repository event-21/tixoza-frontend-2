import React from "react";
import type { Metadata } from "next";
import { CityFeaturedEvents } from "@/components/events/CityFeaturedEvents";
import { EventsListing } from "@/components/events/EventsListing";
import { toFeaturedList } from "@/lib/api/events";
import { getFeaturedEvents } from "@/lib/api/platform";
import type { DatePreset } from "@/components/events/filters";

const DATE_PRESETS: DatePreset[] = ["today", "tomorrow", "weekend", "month"];
const first = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";

export const metadata: Metadata = {
  title: "Events | TixOza",
  description:
    "Discover concerts, sports, comedy, workshops, festivals and experiences happening around you.",
};

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; category?: string | string[]; date?: string | string[] }>;
}) {
  const params = await searchParams;
  const search = first(params.q);
  // ?category= and ?date= come from the home page's "Explore by Mood" pills.
  const category = first(params.category);
  const dateParam = first(params.date) as DatePreset;
  const date = DATE_PRESETS.includes(dateParam) ? dateParam : undefined;
  // All cities; the visitor's chosen city lives in their browser, so CityFeaturedEvents swaps in that city's list.
  const featured = await getFeaturedEvents({ limit: 10 }).then(toFeaturedList).catch(() => []);

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-10 xl:pt-14 pb-10 xl:pb-[60px]">
        {/* No visible hero: the page opens on Featured Events. Screen readers and search still get the title. */}
        <h1 className="sr-only">Events in India</h1>
        <CityFeaturedEvents allCities={featured} />
        <EventsListing key={`${category}|${date ?? ""}`} search={search} category={category ? [category] : undefined} date={date} />
      </div>
    </div>
  );
}

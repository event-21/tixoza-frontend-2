"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { HeroSection } from "@/components/home/HeroSection";
import { ExploreByMood } from "@/components/home/ExploreByMood";
import { EventsYouLove } from "@/components/home/EventsYouLove";
import { FeaturedEventBanner } from "@/components/home/FeaturedEventBanner";
import { WhyExperienceLive } from "@/components/home/WhyExperienceLive";
import { TrendingNearYou } from "@/components/home/TrendingNearYou";
import { loadHomeEvents, type HomeEvents } from "@/lib/homeEvents";
import { useSelectedCity } from "@/lib/selectedCity";

/** The server only knows "all cities" (the choice is in localStorage), so a selected city is loaded here. */
export function HomeContent({ allCities }: { allCities: HomeEvents }) {
  const [city, setCity] = useSelectedCity();
  const forCity = useQuery({
    queryKey: ["events", "home", city],
    queryFn: () => loadHomeEvents(city ?? undefined),
    enabled: !!city,
  });
  const data = city ? forCity.data : allCities;

  return (
    <div className="w-full bg-white">
      {/* Hero Section */}
      <HeroSection events={data?.hero} />

      {/* Explore By Mood Section */}
      <ExploreByMood />

      {/* Events You'll Love Section */}
      <EventsYouLove events={data?.loved ?? null} city={city} onShowAllCities={() => setCity(null)} />

      {/* Featured Event Banner */}
      <FeaturedEventBanner event={data?.featured ?? null} interested={data?.featuredInterest ?? null} />

      {/* Why Experience Live with TixOZA */}
      <WhyExperienceLive />

      {/* Trending Near You */}
      <TrendingNearYou events={data?.trending ?? []} />
    </div>
  );
}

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
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";

/** Featured banner outline while a selected city's events load. */
function FeaturedSkeleton() {
  return (
    <SkeletonRegion label="Loading featured event" className="w-full my-8 sm:my-12 xl:mt-[51px] xl:mb-[46px] px-4 sm:px-6 xl:px-0">
      <Bone className="mx-auto h-[220px] w-full max-w-[1240px] rounded-[20px] sm:h-[300px]" />
    </SkeletonRegion>
  );
}

/** "Trending Near You" outline: heading and four small cards. */
function TrendingSkeleton() {
  return (
    <SkeletonRegion label="Loading trending events" className="w-full my-8 sm:my-12 px-4 sm:px-6 xl:px-0">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-5">
        <div className="flex items-center justify-between">
          <Bone className="h-5 w-40" />
          <Bone className="h-3 w-24" />
        </div>
        <div className="grid grid-cols-1 gap-3 min-[375px]:grid-cols-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 xl:gap-5">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-2.5 rounded-[10px] border border-hex-f4ecee p-2">
              <Bone className="h-32 w-full rounded-[6px] sm:h-36" />
              <Bone className="h-4 w-3/4" />
              <Bone className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** The server only knows "all cities" (the choice is in localStorage), so a selected city is loaded here. */
export function HomeContent({ allCities }: { allCities: HomeEvents }) {
  const [city, setCity] = useSelectedCity();
  const forCity = useQuery({
    queryKey: ["events", "home", city],
    queryFn: () => loadHomeEvents(city ?? undefined),
    enabled: !!city,
    // 4–5 calls per city (upcoming, trending, featured, its detail); public shelves change slowly, so switching
    // cities back and forth reuses them for 5 minutes.
    staleTime: 5 * 60_000,
  });
  const data = city ? forCity.data : allCities;
  const loading = !!city && forCity.isPending;

  return (
    <div className="w-full bg-surface">
      {/* The page's one H1, for search engines and screen readers; the carousel titles are slide captions. */}
      <h1 className="sr-only">{city ? `Live events in ${city}` : "Discover and book live events"} on TixOza</h1>
      {/* Hero Section */}
      <HeroSection events={data?.hero} />

      {/* Explore By Mood Section */}
      <ExploreByMood />

      {/* Events You'll Love Section */}
      <EventsYouLove events={data?.loved ?? null} city={city} onShowAllCities={() => setCity(null)} />

      {/* Featured Event Banner */}
      {loading ? <FeaturedSkeleton /> : <FeaturedEventBanner event={data?.featured ?? null} interested={data?.featuredInterest ?? null} />}

      {/* Why Experience Live with TixOZA */}
      <WhyExperienceLive />

      {/* Trending Near You */}
      {loading ? <TrendingSkeleton /> : <TrendingNearYou events={data?.trending ?? []} />}
    </div>
  );
}

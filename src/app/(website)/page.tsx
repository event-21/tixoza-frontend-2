import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { ExploreByMood } from "@/components/home/ExploreByMood";
import { EventsYouLove } from "@/components/home/EventsYouLove";
import { FeaturedEventBanner } from "@/components/home/FeaturedEventBanner";
import { WhyExperienceLive } from "@/components/home/WhyExperienceLive";
import { TrendingNearYou } from "@/components/home/TrendingNearYou";
import { listEvents, listTrending, toEventCard } from "@/lib/api/events";
import type { ApiEventCard } from "@/lib/api/types";

/** A failed section shouldn't take the whole home page down. */
const orEmpty = (p: Promise<ApiEventCard[]>) => p.catch(() => [] as ApiEventCard[]);

export default async function HomePage() {
  const [events, trending] = await Promise.all([
    orEmpty(listEvents({ ordering: "start_at", page_size: 8 }).then((r) => r.results)),
    orEmpty(listTrending().then((r) => r.results)),
  ]);
  const cards = events.map(toEventCard);
  // Trending is empty until visits/sales come in; fall back to the latest events.
  const trendingCards = trending.length ? trending.slice(0, 4).map(toEventCard) : cards.slice(0, 4);

  return (
    <div className="w-full bg-white">
      {/* Hero Section */}
      <HeroSection />

      {/* Explore By Mood Section */}
      <ExploreByMood />

      {/* Events You'll Love Section */}
      <EventsYouLove events={cards} />

      {/* Featured Event Banner (Coldplay Tour) */}
      <FeaturedEventBanner />

      {/* Why Experience Live with TixOZA */}
      <WhyExperienceLive />

      {/* Trending Near You */}
      <TrendingNearYou events={trendingCards} />
    </div>
  );
}

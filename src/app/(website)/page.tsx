import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { ExploreByMood } from "@/components/home/ExploreByMood";
import { EventsYouLove } from "@/components/home/EventsYouLove";
import { FeaturedEventBanner } from "@/components/home/FeaturedEventBanner";
import { WhyExperienceLive } from "@/components/home/WhyExperienceLive";
import { TrendingNearYou } from "@/components/home/TrendingNearYou";
import { listEvents, listTrending, toEventCard } from "@/lib/api/events";
import { getFeaturedEvents } from "@/lib/api/platform";
import type { ApiEventCard } from "@/lib/api/types";

/** yyyy-mm-dd in India, for the API's date_from */
const todayIst = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** A failed section shouldn't take the whole home page down. */
const orEmpty = (p: Promise<ApiEventCard[]>) => p.catch(() => [] as ApiEventCard[]);

export default async function HomePage() {
  const [events, trending, featured] = await Promise.all([
    // Upcoming only: the list API also returns events that have already ended.
    orEmpty(listEvents({ ordering: "start_at", date_from: todayIst(), page_size: 8 }).then((r) => r.results)),
    orEmpty(listTrending(undefined, 4).then((r) => r.results)),
    orEmpty(getFeaturedEvents({ limit: 1 }).then((r) => r.results)),
  ]);
  const cards = events.map(toEventCard);
  // Trending is empty until visits/sales come in; fall back to the latest events.
  const trendingCards = trending.length ? trending.map(toEventCard) : cards.slice(0, 4);

  return (
    <div className="w-full bg-white">
      {/* Hero Section */}
      <HeroSection />

      {/* Explore By Mood Section */}
      <ExploreByMood />

      {/* Events You'll Love Section */}
      <EventsYouLove events={cards} />

      {/* Featured Event Banner */}
      <FeaturedEventBanner event={featured[0] ? toEventCard(featured[0]) : null} />

      {/* Why Experience Live with TixOZA */}
      <WhyExperienceLive />

      {/* Trending Near You */}
      <TrendingNearYou events={trendingCards} />
    </div>
  );
}

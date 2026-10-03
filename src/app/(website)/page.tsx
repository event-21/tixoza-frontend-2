import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { ExploreByMood } from "@/components/home/ExploreByMood";
import { EventsYouLove } from "@/components/home/EventsYouLove";
import { FeaturedEventBanner } from "@/components/home/FeaturedEventBanner";
import { WhyExperienceLive } from "@/components/home/WhyExperienceLive";
import { TrendingNearYou } from "@/components/home/TrendingNearYou";

export default function HomePage() {
  return (
    <div className="w-full bg-white">
      {/* Hero Section */}
      <HeroSection />

      {/* Explore By Mood Section */}
      <ExploreByMood />

      {/* Events You'll Love Section */}
      <EventsYouLove />

      {/* Featured Event Banner (Coldplay Tour) */}
      <FeaturedEventBanner />

      {/* Why Experience Live with TixOZA */}
      <WhyExperienceLive />

      {/* Trending Near You */}
      <TrendingNearYou />
    </div>
  );
}

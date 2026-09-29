import React from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { EventsYouLove } from "@/components/home/EventsYouLove";

export default function HomePage() {
  return (
    <div className="w-full bg-white pb-20 md:pb-24">
      {/* Hero Section */}
      <HeroSection />

      {/* Events You'll Love Section */}
      <EventsYouLove />
    </div>
  );
}

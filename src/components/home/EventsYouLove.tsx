"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { EventCard } from "@/components/events/EventCard";
import { ALL_EVENTS } from "@/data/events";

// Two rows of the first four curated events, matching the home design.
const HOME_EVENTS = [...ALL_EVENTS.slice(0, 4), ...ALL_EVENTS.slice(0, 4)];

export function EventsYouLove() {
  const [likedEvents, setLikedEvents] = useState<string[]>([]);

  const toggleLike = (key: string) => {
    setLikedEvents((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] font-['Roboto',sans-serif] mt-6 mb-10 xl:mt-[31px] xl:mb-[51px]">

      {/* Header: w-[1240px] h-4 relative */}
      <div className="flex items-center justify-between mb-4 xl:mb-[22px]">
        <div className="flex items-center gap-2">
          <h2 className="text-black text-base sm:text-lg font-semibold font-['Roboto'] leading-4">
            Event You’ll Love
          </h2>
          <Image
            src="/home/heart.svg"
            alt="Heart"
            width={18}
            height={18}
            className="size-4.5 object-contain"
          />
        </div>

        <Link
          href="/events"
          className="text-brand-accent text-xs font-normal font-['Roboto'] underline leading-3 hover:text-brand-deep transition-colors"
        >
          View All Events
        </Link>
      </div>

      {/* Cards Grid: 2 columns on mobile (320px+), 3 on tablet (md:768px+), 4 on desktop (xl:1280px+) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 xl:gap-x-[29px] xl:gap-y-[31px]">
        {HOME_EVENTS.map((event, index) => {
          const key = `${event.id}-${index}`;
          return (
            <EventCard
              key={key}
              event={event}
              liked={likedEvents.includes(key)}
              onToggleLike={() => toggleLike(key)}
            />
          );
        })}
      </div>
    </section>
  );
}

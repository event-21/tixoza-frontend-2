"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { EventCard } from "@/components/events/EventCard";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventCardData } from "@/data/events";

/** `events` is null while a selected city's events load. */
export function EventsYouLove({ events, city, onShowAllCities }: { events: EventCardData[] | null; city?: string | null; onShowAllCities?: () => void }) {
  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] font-['Roboto',sans-serif] mt-6 mb-10 xl:mt-[31px] xl:mb-[51px]">

      {/* Header: w-[1240px] h-4 relative */}
      <div className="flex items-center justify-between mb-4 xl:mb-[22px]">
        <div className="flex items-center gap-2">
          <h2 className="text-foreground text-base sm:text-lg font-semibold font-['Roboto'] leading-4">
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
          className="-my-3 inline-flex min-h-11 items-center px-1 text-brand-accent text-xs font-normal font-['Roboto'] underline leading-3 hover:text-brand-deep transition-colors"
        >
          View All Events
        </Link>
      </div>

      {/* Cards Grid: 2 columns on mobile (320px+), 3 on tablet (md:768px+), 4 on desktop (xl:1280px+) */}
      {events === null ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 xl:gap-x-[29px] xl:gap-y-[31px]" aria-busy="true" aria-label="Loading events">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-56 sm:h-72 rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : events.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 xl:gap-x-[29px] xl:gap-y-[31px]">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500">
          {city ? `No events in ${city} yet.` : "New events are on their way. Check back soon."}
          {city && (
            <button type="button" onClick={onShowAllCities} className="ml-1.5 font-medium text-brand-accent underline cursor-pointer">
              Show all cities
            </button>
          )}
        </p>
      )}
    </section>
  );
}

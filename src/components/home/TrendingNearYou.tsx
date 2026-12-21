"use client";

import React from "react";
import Link from "next/link";
import { formatLongDate, type EventCardData } from "@/data/events";

export function TrendingNearYou({ events }: { events: EventCardData[] }) {
  if (!events.length) return null;
  return (
    <section
      aria-label="Trending Near You"
      className="w-full my-8 sm:my-12 px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif]"
    >
      {/* Centered Desktop Content Container (1240px width baseline) */}
      <div className="w-full max-w-[1240px] mx-auto flex flex-col gap-5">
        
        {/* Header: Title + View All Events Link */}
        <div className="flex items-center justify-between w-full">
          <h2 className="text-foreground text-base sm:text-lg font-semibold font-['Roboto'] leading-4">
            Trending Near You
          </h2>

          <Link
            href="/events"
            className="-my-3 inline-flex min-h-11 items-center px-1 text-brand-accent text-xs font-normal font-['Roboto'] underline leading-3 hover:text-brand-deep transition-colors"
          >
            View All Events
          </Link>
        </div>

        {/* 4 Cards Grid: 1 column on 320-374px, 2 on 375px+, 3 on tablet, 4 on desktop */}
        <div className="grid grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 xl:gap-5">
          {events.map((event) => (
            <Link
              key={event.id}
              href={`/events/${event.id}`}
              className="bg-surface rounded-[10px] border border-brand-accent p-2 flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md transition-all group cursor-pointer"
            >
              {/* Event Image */}
              <div className="w-full h-32 sm:h-36 rounded-[6px] overflow-hidden shrink-0 bg-slate-100 relative">
                <img
                  src={event.image}
                  alt={event.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              {/* Event Details */}
              <div className="w-full px-1 pt-2 flex flex-col justify-between flex-1">
                <div className="flex flex-col">
                  <h3 className="text-slate-900 text-xs sm:text-sm font-semibold font-['Roboto'] leading-5 truncate xl:max-w-[210px] group-hover:text-brand-accent transition-colors">
                    {event.title}
                  </h3>
                  <p className="text-neutral-500 text-xs font-normal font-['Roboto'] leading-5 truncate">
                    {event.venue}
                  </p>
                </div>

                <div>
                  {/* Phones: date and time on their own lines, so the time never trails a dangling "•". */}
                  <span className="text-brand-accent text-xs font-medium font-['Roboto'] leading-5">
                    {(() => {
                      const [date, time] = formatLongDate(event.startsAt).split(" • ");
                      return (
                        <>
                          <span className="block sm:inline">{date}</span>
                          <span className="hidden sm:inline"> • </span>
                          <span className="block sm:inline whitespace-nowrap">{time}</span>
                        </>
                      );
                    })()}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
}

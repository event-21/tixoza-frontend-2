"use client";

import React from "react";
import Link from "next/link";

interface TrendingEventItem {
  id: number;
  title: string;
  venue: string;
  dateTime: string;
  image: string;
}

const TRENDING_EVENTS: TrendingEventItem[] = [
  {
    id: 1,
    title: "Gujarat Street Food & Music Carnival",
    venue: "Sindhu Bhavan Road, Ahmedabad",
    dateTime: "28–29 Oct 2026",
    image:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=600&auto=format&fit=crop",
  },
  {
    id: 2,
    title: "Late Night Indie Acoustic Nights",
    venue: "Vastrapur Amphitheatre, Ahmedabad",
    dateTime: "Every Friday • 9:00 PM",
    image:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop",
  },
  {
    id: 3,
    title: "Ahmedabad Marathon & Wellness",
    venue: "Sabarmati Riverfront, Ahmedabad",
    dateTime: "15 Nov 2026 • 5:30 AM",
    image:
      "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?q=80&w=600&auto=format&fit=crop",
  },
  {
    id: 4,
    title: "Urban Potter’s Clay & Sculpture Workshop",
    venue: "Navrangpura Arts Quarter, Ahmedabad",
    dateTime: "08 Nov 2026 • 3:00 PM",
    image:
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=600&auto=format&fit=crop",
  },
];

export function TrendingNearYou() {
  return (
    <section
      aria-label="Trending Near You"
      className="w-full my-8 sm:my-12 px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif]"
    >
      {/* Centered Desktop Content Container (1240px width baseline) */}
      <div className="w-full max-w-[1240px] mx-auto flex flex-col gap-5">
        
        {/* Header: Title + View All Events Link */}
        <div className="flex items-center justify-between w-full">
          <h2 className="text-black text-lg md:text-[20px] font-semibold font-['Roboto'] leading-4">
            Trending Near You
          </h2>

          <Link
            href="/events"
            className="text-red-500 text-xs font-normal font-['Roboto'] underline leading-3 hover:text-red-700 transition-colors"
          >
            View All Events
          </Link>
        </div>

        {/* 4 Cards Grid: 1 column on 320-374px, 2 on 375px+, 3 on tablet, 4 on desktop */}
        <div className="grid grid-cols-1 min-[375px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 xl:gap-5">
          {TRENDING_EVENTS.map((event) => (
            <Link
              key={event.id}
              href={`/events/${event.id}`}
              className="bg-white rounded-xl border border-red-500 p-2 flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md transition-all group cursor-pointer"
            >
              {/* Event Image */}
              <div className="w-full h-32 sm:h-36 rounded-lg overflow-hidden shrink-0 bg-slate-100 relative">
                <img
                  src={event.image}
                  alt={event.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              {/* Event Details */}
              <div className="w-full px-1 sm:px-2 pt-2 pb-1 flex flex-col justify-between gap-2 flex-1">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-slate-900 text-xs sm:text-sm font-semibold font-['Roboto'] leading-snug sm:leading-5 truncate group-hover:text-red-600 transition-colors">
                    {event.title}
                  </h3>
                  <p className="text-neutral-500 text-[11px] sm:text-xs font-normal font-['Roboto'] leading-tight truncate">
                    {event.venue}
                  </p>
                </div>

                <div className="pt-1">
                  <span className="text-red-500 text-[11px] sm:text-xs font-medium font-['Roboto'] leading-3 tracking-tight">
                    {event.dateTime}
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

import React from "react";
import { BadgeCheck, Zap } from "lucide-react";

interface EventsHeroProps {
  city: string;
  totalEvents: number;
}

export function EventsHero({ city, totalEvents }: EventsHeroProps) {
  return (
    <section aria-labelledby="events-title" className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-[620px]">
        <span className="flex w-fit h-5 items-center gap-1.5 rounded-full bg-[#FDE4EA] px-2 text-xs font-medium text-brand-accent">
          <span className="size-[5px] rounded-full bg-brand-accent" aria-hidden="true" />
          {city} • {totalEvents} Curated Events
        </span>
        <h1
          id="events-title"
          className="mt-2 text-[28px] sm:text-[36px] font-bold leading-[34px] sm:leading-10 tracking-[-0.02em] text-slate-900"
        >
          Events in {city}
        </h1>
        <p className="mt-1.5 sm:mt-1 text-sm sm:text-base leading-6 text-slate-600">
          Discover concerts, sports, comedy, workshops, festivals and experiences happening in {city}.
        </p>
      </div>

      <ul className="flex shrink-0 items-center gap-2" aria-label="Booking guarantees">
        <li className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-2xs">
          <BadgeCheck className="size-3.5 text-brand-accent" aria-hidden="true" />
          100% Genuine Tickets
        </li>
        <li className="inline-flex h-7 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-2xs">
          <Zap className="size-3.5 text-brand-accent" aria-hidden="true" />
          Instant Delivery
        </li>
      </ul>
    </section>
  );
}

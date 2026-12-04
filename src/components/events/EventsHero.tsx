import React from "react";

interface EventsHeroProps {
  city: string;
}

export function EventsHero({ city }: EventsHeroProps) {
  return (
    <section aria-labelledby="events-title">
      <div className="max-w-[620px]">
        <span className="flex w-fit h-5 items-center gap-1.5 rounded-full bg-[#FDE4EA] px-2 text-xs font-medium text-brand-accent">
          <span className="size-[5px] rounded-full bg-brand-accent" aria-hidden="true" />
          Live in {city} • Curated Events
        </span>
        {/* Desktop design has no visible headline (screen readers and SEO still get the h1); phones and tablets show it. */}
        <h1 id="events-title" className="mt-2.5 text-[22px] font-bold leading-7 text-slate-900 sm:text-[26px] sm:leading-8 lg:sr-only">
          Events in {city}
        </h1>
        <p className="mt-2 text-sm sm:text-base leading-6 text-slate-600">
          Discover concerts, sports, comedy, workshops, festivals and experiences happening in {city}.
        </p>
      </div>
    </section>
  );
}

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { FEATURED_EVENTS, formatLongDate, formatPrice, type FeaturedEvent } from "@/data/events";

const BADGE_TONES: Record<FeaturedEvent["badge"]["tone"], string> = {
  amber: "bg-amber-500",
  brand: "bg-brand-accent",
  green: "bg-emerald-600",
};

export function FeaturedEvents() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [updateArrows]);

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: "smooth" });
  };

  return (
    <section aria-labelledby="featured-title" className="mt-10 sm:mt-[51px]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 id="featured-title" className="text-lg sm:text-[23px] font-bold leading-7 tracking-[-0.01em] text-slate-900 whitespace-nowrap">
            Featured Events
          </h2>
          <span className="hidden min-[400px]:inline-flex h-[22px] items-center gap-1.5 rounded-full border border-brand-accent/25 bg-[#FDE4EA] px-2.5 text-[11px] font-medium text-brand-accent whitespace-nowrap">
            <span className="size-[5px] rounded-full bg-brand-accent" aria-hidden="true" />
            Curated Handpicked Experiences
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            disabled={!canPrev}
            aria-label="Previous featured events"
            className="size-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 shadow-2xs transition hover:border-brand-accent hover:text-brand-accent disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-700 cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            disabled={!canNext}
            aria-label="Next featured events"
            className="size-7 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 shadow-2xs transition hover:border-brand-accent hover:text-brand-accent disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-700 cursor-pointer disabled:cursor-default"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* Snap carousel: 3 cards per view on desktop, peeking cards on touch screens */}
      <div
        ref={trackRef}
        onScroll={updateArrows}
        className="mt-4 sm:mt-[34px] -mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0 flex gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth scrollbar-none pb-1"
      >
        {FEATURED_EVENTS.map((event) => (
          <article
            key={event.id}
            className="snap-start shrink-0 w-[85%] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-40px)/3)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.06)] group"
          >
            <div className="relative h-[176px] overflow-hidden bg-slate-200">
              <img
                src={event.image}
                alt={event.title}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <span
                className={`absolute left-[10px] top-[10px] rounded-[4px] px-2 py-0.5 text-[10px] font-bold uppercase leading-4 tracking-wide text-white ${BADGE_TONES[event.badge.tone]}`}
              >
                {event.badge.label}
              </span>
              <div className="absolute inset-x-[10px] bottom-3">
                <p className="text-xs font-medium text-amber-400 truncate">{event.kicker}</p>
                <h3 className="mt-1 text-base font-bold leading-5 text-white truncate">{event.title}</h3>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-3.5">
              <div className="min-w-0">
                <p className="text-xs text-slate-600 truncate">{formatLongDate(event.startsAt)}</p>
                <p className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="text-[15px] font-bold text-brand-accent">{formatPrice(event.price)}</span>
                  <span className="text-[11px] text-slate-400">onwards</span>
                </p>
              </div>
              <Link
                href={`/events/${event.id}`}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-rose-50 px-3 text-xs font-semibold text-brand-accent transition hover:bg-rose-100 active:scale-95"
              >
                View Details
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

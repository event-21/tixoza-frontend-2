"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { formatFromPrice, formatLongDate, type FeaturedEvent } from "@/data/events";

const BADGE_TONES: Record<FeaturedEvent["badge"]["tone"], string> = {
  amber: "bg-amber-500",
  brand: "bg-brand-accent dark:bg-[#c73f50]",
  green: "bg-emerald-600",
};

export function FeaturedEvents({ events }: { events: FeaturedEvent[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  // Scroll progress bar: thumb width = visible share of the track, offset = how far along we are.
  const [thumb, setThumb] = useState({ size: 1, offset: 0 });

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < max - 4);
    const size = el.scrollWidth ? el.clientWidth / el.scrollWidth : 1;
    setThumb({ size, offset: max > 0 ? (el.scrollLeft / max) * (1 - size) : 0 });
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

  if (!events.length) return null;

  return (
    <section aria-labelledby="featured-title">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 id="featured-title" className="text-lg sm:text-[23px] font-bold leading-7 tracking-[-0.01em] text-slate-900 whitespace-nowrap">
            Featured Events
          </h2>
          <span className="hidden min-[400px]:inline-flex h-[22px] items-center gap-1.5 rounded-full border border-brand-accent/25 bg-hex-fde4ea px-2.5 text-[11px] font-medium text-brand-accent whitespace-nowrap">
            <span className="size-[5px] rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />
            Curated Handpicked Experiences
          </span>
        </div>
      </div>

      {/* Snap carousel: 3 cards per view on desktop, peeking cards on touch screens */}
      <div className="relative mt-4 sm:mt-[34px]">
        <div
          ref={trackRef}
          onScroll={updateArrows}
          className="-mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0 flex gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth scrollbar-none pb-1"
        >
          {events.map((event) => (
            <article
              key={event.id}
              className="relative snap-start shrink-0 w-[85%] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-40px)/3)] overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.06)] group"
            >
              {/* Whole card opens the detail page; Book Now sits above this layer */}
              <Link href={`/events/${event.id}`} aria-hidden="true" tabIndex={-1} className="card-hit absolute inset-0 z-[1]" />
              <div className="relative h-[176px] overflow-hidden bg-slate-200">
                <img
                  src={event.image}
                  alt={event.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <span
                  className={`absolute left-[10px] top-[10px] rounded-[4px] px-2 py-0.5 text-xs font-bold uppercase leading-4 tracking-wide text-white ${BADGE_TONES[event.badge.tone]}`}
                >
                  {event.badge.label}
                </span>
                <div className="absolute inset-x-[10px] bottom-3">
                  <p className="text-xs font-medium text-amber-400 dark:text-[#ffb900] truncate">{event.kicker}</p>
                  <h3 className="mt-1 text-base font-bold leading-5 text-white truncate">{event.title}</h3>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-3.5">
                <div className="min-w-0">
                  <p className="text-xs text-slate-600 truncate">{formatLongDate(event.startsAt)}</p>
                  <p className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-[15px] font-bold text-brand-accent">{formatFromPrice(event.price)}</span>
                    {!!event.price && <span className="text-[11px] text-slate-400">onwards</span>}
                  </p>
                </div>
                <Link
                  href={`/events/${event.id}`}
                  className="relative z-[2] inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-rose-50 px-3 text-xs font-semibold text-brand-accent transition hover:bg-rose-100 active:scale-95"
                >
                  {event.price === null ? "View event" : "Book Now"}
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* Edge fades + floating glass arrows (pointer devices); touch users swipe */}
        {(["prev", "next"] as const).map((side) => {
          const isPrev = side === "prev";
          const active = isPrev ? canPrev : canNext;
          const Icon = isPrev ? ChevronLeft : ChevronRight;
          return (
            <React.Fragment key={side}>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 hidden w-16 sm:block transition-opacity duration-300 ${
                  isPrev ? "left-0 bg-gradient-to-r" : "right-0 bg-gradient-to-l"
                } from-surface via-surface/60 to-transparent ${active ? "opacity-100" : "opacity-0"}`}
              />
              <button
                type="button"
                onClick={() => scrollByCard(isPrev ? -1 : 1)}
                disabled={!active}
                tabIndex={active ? 0 : -1}
                aria-label={isPrev ? "Previous featured events" : "Next featured events"}
                className={`absolute top-[88px] z-10 hidden sm:flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-surface/70 bg-surface/80 text-slate-800 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.35)] ring-1 ring-slate-900/5 backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-surface hover:text-brand-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${
                  isPrev ? "left-0 -translate-x-1/2" : "right-0 translate-x-1/2"
                } ${active ? "opacity-100" : "pointer-events-none opacity-0 scale-75"}`}
              >
                <Icon className="size-5" strokeWidth={2.25} aria-hidden="true" />
              </button>
            </React.Fragment>
          );
        })}
      </div>

      {/* Scroll progress */}
      {thumb.size < 1 && (
        <div className="mx-auto mt-4 sm:mt-5 h-1 w-24 sm:w-32 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
          <div
            className="h-full rounded-full bg-brand-accent dark:bg-[#c73f50] transition-[margin] duration-150 ease-out"
            style={{ width: `${thumb.size * 100}%`, marginLeft: `${thumb.offset * 100}%` }}
          />
        </div>
      )}
    </section>
  );
}

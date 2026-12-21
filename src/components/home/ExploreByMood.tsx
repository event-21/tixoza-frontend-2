"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getEventsMeta } from "@/lib/api/platform";
import { categoryMeta } from "@/data/events";
import { EVENT_CATEGORIES } from "@/lib/validation";

interface MoodItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  /** Colourful 3D-style icon shown in the pill's circle. */
  emoji: string;
}

/** Time-based moods always lead the row; the categories follow. */
const TIME_MOODS: MoodItem[] = [
  { id: "tonight", title: "Tonight", subtitle: "Let’s Go Live!", href: "/events?date=today", emoji: "🌃" },
  { id: "weekend", title: "Weekend", subtitle: "Plan Ahead", href: "/events?date=weekend", emoji: "🗓️" },
];

/** Icon and tagline per category, matched on the start of the name. */
const CATEGORY_ART: { match: RegExp; emoji: string; subtitle: string }[] = [
  { match: /^(music|concert)/i, emoji: "🎵", subtitle: "Handpicked" },
  { match: /^dat(e|ing)/i, emoji: "💑", subtitle: "Plan a Date" },
  { match: /^part(y|ies)/i, emoji: "🪩", subtitle: "Let’s Celebrate" },
  { match: /^(comedy|stand-?up)/i, emoji: "🤣", subtitle: "Around You" },
  { match: /^workshop/i, emoji: "🎨", subtitle: "Learn by Doing" },
  { match: /^business/i, emoji: "💼", subtitle: "Meet & Network" },
  { match: /^art/i, emoji: "🎭", subtitle: "Shows & Exhibits" },
  { match: /^class/i, emoji: "📚", subtitle: "Learn & Grow" },
  { match: /^sport/i, emoji: "⚽", subtitle: "Group Fun" },
  { match: /^food/i, emoji: "🍕", subtitle: "Family & Friends" },
  { match: /^club/i, emoji: "🕺", subtitle: "Dance All Night" },
  { match: /^tech/i, emoji: "💻", subtitle: "Tech & Talks" },
  { match: /^fest/i, emoji: "🎪", subtitle: "Big Celebrations" },
  { match: /^theat/i, emoji: "🎟️", subtitle: "Plays & Drama" },
  { match: /^(kid|family)/i, emoji: "🧸", subtitle: "Fun for All Ages" },
  { match: /^(health|well)/i, emoji: "🧘", subtitle: "Mind & Body" },
  { match: /^fit/i, emoji: "🏋️", subtitle: "Move & Sweat" },
  { match: /^spirit/i, emoji: "🕉️", subtitle: "Find Your Peace" },
  { match: /^exhib/i, emoji: "🖼️", subtitle: "See & Explore" },
  { match: /^(film|movie|screen)/i, emoji: "🎬", subtitle: "Big Screen Nights" },
  { match: /^conf/i, emoji: "🎤", subtitle: "Ideas & Speakers" },
  { match: /^(community|meetup)/i, emoji: "🤝", subtitle: "Meet New People" },
  { match: /^(advent|outdoor)/i, emoji: "🏕️", subtitle: "Into the Wild" },
  { match: /^gam/i, emoji: "🎮", subtitle: "Play & Compete" },
  { match: /^fash/i, emoji: "👗", subtitle: "Style & Trends" },
  { match: /^(charit|cause)/i, emoji: "💖", subtitle: "Give Back" },
  { match: /^student/i, emoji: "🎓", subtitle: "Campus Vibes" },
];

function categoryMood(name: string): MoodItem {
  const art = CATEGORY_ART.find((a) => a.match.test(name));
  return {
    id: `cat-${name}`,
    // Organizers type categories freely ("comedy", "Sport"): show them capitalised.
    title: name.charAt(0).toUpperCase() + name.slice(1),
    subtitle: art?.subtitle ?? "Explore Events",
    href: `/events?category=${encodeURIComponent(name)}`,
    emoji: art?.emoji ?? categoryMeta(name.toLowerCase()).emoji,
  };
}

/**
 * Every category from the organizer form, in its order, then any other category real events already use
 * (typed under "Others") that the list doesn't cover, so those events stay one tap away.
 * "Food" is covered by "Food & Drink": a listed name that starts with it counts.
 */
function rowCategories(live: string[]) {
  const fixed: string[] = [...EVENT_CATEGORIES];
  const covered = (name: string) => fixed.some((c) => c.toLowerCase().startsWith(name.toLowerCase()));
  const extras = [...new Set(live.map((c) => c.trim()).filter(Boolean))].filter((c) => !covered(c));
  return [...fixed, ...extras];
}

/** Auto-scroll speed, px per second. */
const AUTO_SPEED = 30;

const PILL = 180;

/** Smallest distance the shrinking is spread over, px: on phones the neighbours would shrink too hard otherwise. */
const MIN_RADIUS = 280;

/**
 * Picker look on a flat, straight row: the middle pill is full size, the others shrink and fade towards both ends.
 * Nothing is tilted. Only looks change; scroll positions stay those of the plain row.
 */
function paintRow(row: HTMLElement) {
  const items = row.children as HTMLCollectionOf<HTMLElement>;
  if (items.length < 2) return;
  const first = items[0].offsetLeft + items[0].offsetWidth / 2;
  const pitch = items[1].offsetLeft - items[0].offsetLeft;
  const half = row.clientWidth / 2;
  const middle = row.scrollLeft + half;
  const radius = Math.max(half, MIN_RADIUS);
  for (let i = 0; i < items.length; i++) {
    const { style } = items[i];
    const offset = first + i * pitch - middle;
    const angle = offset / radius;
    if (Math.abs(angle) >= Math.PI / 2) {
      // Past the ends of the row
      if (style.opacity !== "0") {
        style.opacity = "0";
        style.transform = "none";
        style.pointerEvents = "none";
        style.zIndex = "0";
        style.filter = "";
      }
      continue;
    }
    const facing = Math.cos(angle);
    // Pills close up by as much as they shrink (this is the integral of the scale), so the gaps stay in proportion.
    const shift = (radius * (angle + Math.sin(angle))) / 2 - offset;
    style.transform = `translateX(${shift.toFixed(2)}px) scale(${((1 + facing) / 2).toFixed(4)})`;
    style.opacity = facing.toFixed(3);
    // Sharp in the middle, more and more blurred towards the ends.
    const blur = Math.max(0, (1 - facing - 0.12) * 6);
    style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "";
    style.pointerEvents = "";
    style.zIndex = String(Math.round(facing * 100));
  }
}

export function ExploreByMood() {
  // events/meta adds any category real events use beyond the standard list.
  const meta = useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000, retry: false });
  const moods = [...TIME_MOODS, ...rowCategories(meta.data?.categories ?? []).map(categoryMood)];

  const rowRef = useRef<HTMLUListElement>(null);
  const count = useRef(moods.length);
  // Updated before the layout effects below read it.
  useLayoutEffect(() => {
    count.current = moods.length;
  }, [moods.length]);

  /** Width of one copy of the list: from the first pill of copy 1 to the first pill of copy 2. */
  const setWidth = useCallback(() => {
    const row = rowRef.current;
    const n = count.current;
    if (!row || row.children.length < 2 * n) return 0;
    return (row.children[n] as HTMLElement).offsetLeft - (row.children[0] as HTMLElement).offsetLeft;
  }, []);

  // Endless row: the list is drawn three times and the view starts on the middle copy. Once it drifts half a copy
  // towards either end it jumps back by exactly one copy, which looks identical, so it never runs out.
  useLayoutEffect(() => {
    const row = rowRef.current;
    const w = setWidth();
    if (!row || !w) return;
    // "Tonight" starts in the middle.
    const start = row.children[count.current] as HTMLElement;
    row.scrollTo({ left: start.offsetLeft + start.offsetWidth / 2 - row.clientWidth / 2, behavior: "instant" });
    paintRow(row);
  }, [moods.length, setWidth]);

  // Auto-scroll: the row drifts left on its own and stops while a visitor points at it, touches it or tabs into it
  // (and for a little while after a touch). Off for anyone who asked for reduced motion.
  const paused = useRef(false);
  const resumeAt = useRef(0);
  const pause = useCallback(() => {
    paused.current = true;
  }, []);
  const resumeSoon = useCallback((ms: number) => {
    paused.current = false;
    resumeAt.current = performance.now() + ms;
  }, []);
  useEffect(() => {
    const row = rowRef.current;
    if (!row || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pos = row.scrollLeft;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const dt = Math.min(now - last, 50);
      last = now;
      // A drag, a wheel or the loop jump moved the row: carry on from there.
      if (Math.abs(row.scrollLeft - pos) > 2) pos = row.scrollLeft;
      if (!paused.current && now >= resumeAt.current) {
        pos += (AUTO_SPEED * dt) / 1000;
        row.scrollLeft = pos;
        paintRow(row);
      }
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const onScroll = useCallback(() => {
    const row = rowRef.current;
    const w = setWidth();
    if (!row || !w) return;
    if (row.scrollLeft < w * 0.5) row.scrollTo({ left: row.scrollLeft + w, behavior: "instant" });
    else if (row.scrollLeft > w * 1.5) row.scrollTo({ left: row.scrollLeft - w, behavior: "instant" });
    paintRow(row);
  }, [setWidth]);

  // Tabbing to a pill brings it to the middle; a mouse click doesn't move the row.
  const onFocus = useCallback((e: React.FocusEvent<HTMLElement>) => {
    pause();
    const row = rowRef.current;
    const item = e.target.closest("li");
    if (!row || !item || !e.target.matches(":focus-visible")) return;
    row.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - row.clientWidth / 2, behavior: "instant" });
  }, [pause]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const ro = new ResizeObserver(() => paintRow(row));
    ro.observe(row);
    return () => ro.disconnect();
  }, []);

  return (
    <section
      aria-labelledby="explore-by-mood"
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] font-['Roboto',sans-serif] mt-6 mb-6 xl:mt-[21px] xl:mb-[31px]"
    >
      {/* Section Title */}
      <div className="flex items-center justify-between mb-1.5 xl:mb-4">
        <h2 id="explore-by-mood" className="text-foreground text-base sm:text-lg font-semibold font-['Roboto'] leading-4">
          Explore by Mood
        </h2>
      </div>

      {/* Mood pills on one line: Tonight and Weekend, then every event category. On phones the row runs to the
          screen edge. Pills shrink, blur and fade away from the middle (paintRow),
          and the row's own ends fade out, so nothing stops at a hard edge. The list
          repeats (copies 1 and 3 are hidden from screen readers and the keyboard) so the row scrolls endlessly. */}
      <ul
        ref={rowRef}
        onScroll={onScroll}
        onPointerEnter={(e) => e.pointerType === "mouse" && pause()}
        onPointerLeave={(e) => e.pointerType === "mouse" && resumeSoon(0)}
        onTouchStart={pause}
        onTouchEnd={() => resumeSoon(2500)}
        onFocus={onFocus}
        onBlur={() => resumeSoon(0)}
        className="relative isolate -mx-4 flex [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)] items-center gap-3 overflow-x-auto overflow-y-hidden px-4 py-3 scrollbar-none sm:mx-0 sm:gap-4 sm:px-0"
      >
        {[0, 1, 2].flatMap((copy) => moods.map((mood) => {
          const clone = copy !== 1;
          return (
            <li key={`${copy}-${mood.id}`} className="shrink-0" style={{ width: PILL }} aria-hidden={clone || undefined}>
              {/* Every pill starts plain; hover (or keyboard focus) gives it the brand gradient. */}
              <Link
                href={mood.href}
                tabIndex={clone ? -1 : undefined}
                className="group w-full h-[52px] rounded-[43px] px-1 flex items-center gap-2.5 transition-all duration-300 select-none text-left active:scale-[0.98] bg-surface border border-brand-accent shadow-2xs hover:border-transparent hover:bg-[linear-gradient(98.67deg,#421824_7.29%,var(--color-brand-accent)_97.49%)] hover:shadow-sm focus-visible:border-transparent focus-visible:bg-[linear-gradient(98.67deg,#421824_7.29%,var(--color-brand-accent)_97.49%)] focus-visible:outline-none"
              >
                {/* Left Side Circle: 44px x 44px */}
                <span
                  className="w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 bg-hex-ffeee5 border border-brand-accent transition-all duration-300 group-hover:border-2 group-hover:border-surface/70 group-hover:shadow-[0_0_0_3px_rgba(255,255,255,0.15)] group-focus-visible:border-2 group-focus-visible:border-surface/70"
                >
                  <span className="text-[22px] leading-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]" aria-hidden="true">
                    {mood.emoji}
                  </span>
                </span>

                {/* Text Column */}
                <span className="flex flex-col justify-center min-w-0 pr-2">
                  <span className="text-sm font-semibold font-['Roboto'] leading-4 truncate text-foreground group-hover:text-white group-focus-visible:text-white">
                    {mood.title}
                  </span>
                  <span className="text-xs font-normal font-['Roboto'] leading-3 mt-1 truncate text-foreground/70 group-hover:text-white/80 group-focus-visible:text-white/80">
                    {mood.subtitle}
                  </span>
                </span>
              </Link>
            </li>
          );
        }))}
      </ul>
    </section>
  );
}

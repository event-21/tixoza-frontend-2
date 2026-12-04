"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { getEventsMeta } from "@/lib/api/platform";
import { categoryMeta } from "@/data/events";

interface MoodItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  /** An illustration from /public/home, or an emoji for categories without one. */
  icon: { src: string } | { emoji: string };
}

/** Time-based moods always lead the row; the categories follow. */
const TIME_MOODS: MoodItem[] = [
  { id: "tonight", title: "Tonight", subtitle: "Let’s Go Live!", href: "/events?date=today", icon: { src: "/home/tonight.svg" } },
  { id: "weekend", title: "Weekend", subtitle: "Plan Ahead", href: "/events?date=weekend", icon: { src: "/home/weekend.svg" } },
];

/** Hand-drawn icons and taglines for the categories that have them; matched on the start of the category name. */
const CATEGORY_ART: { match: RegExp; icon: string; subtitle: string }[] = [
  { match: /^(music|concert)/i, icon: "/home/music.svg", subtitle: "Handpicked" },
  { match: /^sport/i, icon: "/home/sports.svg", subtitle: "Group Fun" },
  { match: /^(comedy|stand-?up)/i, icon: "/home/comedy.svg", subtitle: "Around You" },
  { match: /^food/i, icon: "/home/foodnight.svg", subtitle: "Family & Friends" },
];

function categoryMood(name: string): MoodItem {
  const art = CATEGORY_ART.find((a) => a.match.test(name));
  return {
    id: `cat-${name}`,
    // Organizers type categories freely ("comedy", "Sport"): show them capitalised.
    title: name.charAt(0).toUpperCase() + name.slice(1),
    subtitle: art?.subtitle ?? "Explore Events",
    href: `/events?category=${encodeURIComponent(name)}`,
    icon: art ? { src: art.icon } : { emoji: categoryMeta(name.toLowerCase()).emoji },
  };
}

export function ExploreByMood() {
  // Same query as the events page filters, so both always offer the same categories.
  const meta = useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000, retry: false });
  const categories = [...new Set((meta.data?.categories ?? []).map((c) => c.trim()).filter(Boolean))];
  const moods = [...TIME_MOODS, ...categories.map(categoryMood)];

  return (
    <section
      aria-labelledby="explore-by-mood"
      className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] font-['Roboto',sans-serif] mt-6 mb-6 xl:mt-[21px] xl:mb-[31px]"
    >
      {/* Section Title */}
      <div className="flex items-center justify-between mb-4 xl:mb-7">
        <h2 id="explore-by-mood" className="text-black text-base sm:text-lg font-semibold font-['Roboto'] leading-4">
          Explore by Mood
        </h2>
      </div>

      {/* Mood pills, 180 × 52 each: Tonight and Weekend, then every event category. Phones and tablets scroll sideways; desktops wrap, since mice can't swipe. */}
      <ul className="-mx-4 flex items-center gap-3 overflow-x-auto px-4 py-0.5 pb-2 scrollbar-none sm:mx-0 sm:gap-4 sm:px-0 sm:pb-0.5 lg:flex-wrap lg:overflow-visible">
        {moods.map((mood, i) => {
          // The first pill keeps the brand gradient, as in the design.
          const featured = i === 0;
          return (
            <li key={mood.id} className="shrink-0">
              <Link
                href={mood.href}
                className={`w-[180px] h-[52px] rounded-[43px] px-1 flex items-center gap-2.5 transition-all duration-300 select-none text-left active:scale-[0.98] ${
                  featured
                    ? "bg-[linear-gradient(98.67deg,#421824_7.29%,#C73F50_97.49%)] shadow-sm hover:brightness-110"
                    : "bg-white border border-[#C73F50] hover:bg-rose-50 shadow-2xs"
                }`}
              >
                {/* Left Side Circle: 44px x 44px */}
                <span
                  className={`w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 ${
                    featured
                      ? "bg-[linear-gradient(135deg,rgba(193,61,78,0.1)_19.37%,rgba(199,63,80,0.1)_83.75%)]"
                      : "bg-[#FFEEE5] border border-[#C73F50]"
                  }`}
                >
                  {"src" in mood.icon ? (
                    <Image src={mood.icon.src} alt="" width={24} height={24} className="w-6 h-6 object-contain" priority={featured} />
                  ) : (
                    <span className="text-xl leading-none" aria-hidden="true">
                      {mood.icon.emoji}
                    </span>
                  )}
                </span>

                {/* Text Column */}
                <span className="flex flex-col justify-center min-w-0 pr-2">
                  <span className={`text-sm font-semibold font-['Roboto'] leading-4 truncate ${featured ? "text-white" : "text-black"}`}>
                    {mood.title}
                  </span>
                  <span className={`text-xs font-normal font-['Roboto'] leading-3 mt-1 truncate ${featured ? "text-white/80" : "text-black/70"}`}>
                    {mood.subtitle}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

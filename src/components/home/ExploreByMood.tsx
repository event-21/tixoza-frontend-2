"use client";

import React, { useState } from "react";
import Image from "next/image";

interface MoodItem {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
}

const MOODS: MoodItem[] = [
  {
    id: "tonight",
    title: "Tonight",
    subtitle: "Let’s Go Live!",
    icon: "/home/tonight.svg",
  },
  {
    id: "weekend",
    title: "Weekend",
    subtitle: "Plan Ahead",
    icon: "/home/weekend.svg",
  },
  {
    id: "music",
    title: "Music",
    subtitle: "Handpicked",
    icon: "/home/music.svg",
  },
  {
    id: "sports",
    title: "Sports",
    subtitle: "Group Fun",
    icon: "/home/sports.svg",
  },
  {
    id: "comedy",
    title: "Comedy",
    subtitle: "Around You",
    icon: "/home/comedy.svg",
  },
  {
    id: "food-night",
    title: "Food Night",
    subtitle: "Family & Friends",
    icon: "/home/foodnight.svg",
  },
];

export function ExploreByMood() {
  const [activeMood, setActiveMood] = useState<string>("tonight");

  return (
    <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] font-['Roboto',sans-serif] mt-6 mb-6 xl:mt-[21px] xl:mb-[31px]">
      {/* Section Title */}
      <div className="flex items-center justify-between mb-4 xl:mb-7">
        <h2 className="text-black text-base sm:text-lg font-semibold font-['Roboto'] leading-4">
          Explore by Mood
        </h2>
      </div>

      {/* Mood Pills: 180px x 52px each, 6 distributed across 1240px container */}
      <div className="flex items-center gap-3 sm:gap-4 xl:gap-0 xl:justify-between overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
        {MOODS.map((mood) => {
          const isActive = activeMood === mood.id;

          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => setActiveMood(mood.id)}
              className={`w-[180px] h-[52px] rounded-[43px] px-1 flex items-center gap-2.5 transition-all duration-300 cursor-pointer select-none shrink-0 text-left active:scale-[0.98] ${
                isActive
                  ? "bg-[linear-gradient(98.67deg,#421824_7.29%,#C73F50_97.49%)] shadow-sm"
                  : "bg-white border border-[#C73F50] hover:bg-rose-50/40 shadow-2xs"
              }`}
            >
              {/* Left Side Circle: 44px x 44px */}
              <div
                className={`w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isActive
                    ? "bg-[linear-gradient(135deg,rgba(193,61,78,0.1)_19.37%,rgba(199,63,80,0.1)_83.75%)]"
                    : "bg-[#FFEEE5] border border-[#C73F50]"
                }`}
              >
                <Image
                  src={mood.icon}
                  alt={mood.title}
                  width={24}
                  height={24}
                  className="w-6 h-6 object-contain"
                  priority={mood.id === "tonight"}
                />
              </div>

              {/* Text Column */}
              <div className="flex flex-col justify-center min-w-0 pr-2">
                <span
                  className={`text-sm font-semibold font-['Roboto'] leading-4 truncate ${
                    isActive ? "text-white" : "text-black"
                  }`}
                >
                  {mood.title}
                </span>
                <span
                  className={`text-xs font-normal font-['Roboto'] leading-3 mt-1 truncate ${
                    isActive ? "text-white/80" : "text-black/70"
                  }`}
                >
                  {mood.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}


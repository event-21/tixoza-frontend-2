"use client";

import React, { useState } from "react";
import { Sparkles, Sun, Music, Trophy, Smile, Utensils } from "lucide-react";

export function ExploreByMood() {
  const [selectedMood, setSelectedMood] = useState("Tonight");

  const moods = [
    { id: "Tonight", title: "Tonight", subtitle: "Let's Go Live!", icon: Sparkles },
    { id: "Weekend", title: "Weekend", subtitle: "Plan Ahead", icon: Sun },
    { id: "Music", title: "Music", subtitle: "Handpicked", icon: Music },
    { id: "Sports", title: "Sports", subtitle: "Group Fun", icon: Trophy },
    { id: "Comedy", title: "Comedy", subtitle: "Around You", icon: Smile },
    { id: "Food Night", title: "Food Night", subtitle: "Family & Friends", icon: Utensils },
  ];

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-[100px]">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl md:text-2xl font-bold text-gray-950 tracking-tight font-['Roboto']">
          Explore by Mood
        </h2>
      </div>

      <div className="flex md:grid md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 font-['Roboto'] overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        {moods.map((mood) => {
          const Icon = mood.icon;
          const isSelected = selectedMood === mood.id;

          return (
            <button
              key={mood.id}
              onClick={() => setSelectedMood(mood.id)}
              className={`shrink-0 w-[155px] md:w-auto p-3.5 rounded-2xl flex items-center justify-between transition-all duration-200 cursor-pointer text-left border active:scale-95 snap-start ${
                isSelected
                  ? "bg-gradient-to-br from-[#480914] to-[#E11D48] text-white border-transparent shadow-md"
                  : "bg-neutral-50 hover:bg-rose-50/50 text-gray-900 border-red-500/30 hover:border-red-500"
              }`}
            >
              <div>
                <div className={`text-sm font-bold ${isSelected ? "text-white" : "text-gray-900"}`}>
                  {mood.title}
                </div>
                <div className={`text-[11px] ${isSelected ? "text-white/80" : "text-neutral-500"}`}>
                  {mood.subtitle}
                </div>
              </div>
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ml-2 ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-rose-100/80 text-[#BE123C]"
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

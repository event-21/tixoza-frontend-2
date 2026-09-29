"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, MapPin, Calendar } from "lucide-react";

export function TrendingNearYou() {
  const trendingEvents = [
    {
      id: 101,
      title: "Gujarat Street Food & Music Fest",
      venue: "Sindhu Bhavan Road, Ahmedabad",
      date: "28–29 Oct 2026",
      price: "₹199",
      image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=600&auto=format&fit=crop",
    },
    {
      id: 102,
      title: "Late Night Indie Acoustic Live",
      venue: "Vastrapur Amphitheatre, Ahmedabad",
      date: "Every Friday • 9:00 PM",
      price: "₹349",
      image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=600&auto=format&fit=crop",
    },
    {
      id: 103,
      title: "Ahmedabad Marathon 2026",
      venue: "Sabarmati Riverfront, Ahmedabad",
      date: "15 Nov 2026 • 5:30 AM",
      price: "₹750",
      image: "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?q=80&w=600&auto=format&fit=crop",
    },
    {
      id: 104,
      title: "Urban Potter’s Clay Workshop",
      venue: "Navrangpura Arts Quarter, Ahmedabad",
      date: "08 Nov 2026 • 3:00 PM",
      price: "₹599",
      image: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=600&auto=format&fit=crop",
    },
  ];

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-[100px] font-['Roboto']">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-950 tracking-tight font-['Martel_Sans']">
            Trending Near You
          </h2>
          <p className="text-xs text-neutral-500 hidden sm:block mt-0.5">
            Hot spots and fast-filling weekend activities in your city
          </p>
        </div>
        <Link
          href="/events"
          className="text-xs sm:text-sm font-bold text-[#C73F50] hover:text-[#421824] flex items-center gap-1 transition-colors"
        >
          <span>View All</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {trendingEvents.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-rose-200/60 hover:border-[#C73F50] transition-all duration-300 overflow-hidden shadow-2xs hover:shadow-md flex flex-col group cursor-pointer active:scale-[0.99]"
          >
            <div className="relative h-36 sm:h-40 w-full bg-slate-100 overflow-hidden">
              <img
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-md text-[#C73F50] text-[11px] font-extrabold shadow-2xs">
                {item.price}
              </div>
            </div>
            <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-[#C73F50] transition-colors font-['Martel_Sans']">
                  {item.title}
                </h3>
                <div className="flex items-center gap-1 text-xs text-neutral-500 line-clamp-1 mt-1">
                  <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                  <span>{item.venue}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#C73F50]">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>{item.date}</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#C73F50] transition-colors" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

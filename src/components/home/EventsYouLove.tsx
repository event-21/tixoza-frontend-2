"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, MapPin, ChevronRight, Calendar, Clock, Sparkles } from "lucide-react";

export function EventsYouLove() {
  const [likedEvents, setLikedEvents] = useState<number[]>([]);

  const toggleLike = (id: number) => {
    setLikedEvents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const events = [
    {
      id: 1,
      category: "SPORTS",
      date: "OCT 20, TUE",
      time: "10:00 AM",
      title: "RR vs RCB - IPL 2026",
      venue: "Narendra Modi Stadium, Motera",
      price: "₹1,500",
      image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=800&auto=format&fit=crop",
      tag: "Filling Fast",
    },
    {
      id: 2,
      category: "MUSIC",
      date: "OCT 25, SAT",
      time: "07:30 PM",
      title: "Alan Walker - Walkerworld Tour",
      venue: "GMDC Arena, Ahmedabad",
      price: "₹2,999",
      image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800&auto=format&fit=crop",
      tag: "Trending",
    },
    {
      id: 3,
      category: "NAVRATRI",
      date: "OCT 28, TUE",
      time: "08:00 PM",
      title: "Navratri Grand Garba Mahotsav",
      venue: "Karnavati Club, SG Highway",
      price: "₹799",
      image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop",
      tag: "Popular",
    },
    {
      id: 4,
      category: "COMEDY",
      date: "NOV 02, SUN",
      time: "07:00 PM",
      title: "Zakir Khan Live - Standup",
      venue: "Pandit Dindayal Auditorium, Bodakdev",
      price: "₹499",
      image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=800&auto=format&fit=crop",
      tag: "Almost Full",
    },
  ];

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-[100px] font-['Roboto']">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-950 tracking-tight font-['Martel_Sans']">
            Events You’ll Love
          </h2>
          <p className="text-xs text-neutral-500 hidden sm:block mt-0.5">
            Handpicked live entertainment curated for your city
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

      {/* Grid: 1 col on mobile, 2 on tablet, 4 on desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {events.map((item) => {
          const isLiked = likedEvents.includes(item.id);

          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl shadow-xs hover:shadow-md transition-all duration-300 border border-slate-200/90 overflow-hidden flex flex-col group active:scale-[0.99]"
            >
              {/* Event Image Banner */}
              <div className="relative h-44 sm:h-48 w-full bg-slate-100 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                
                {/* Category Badge */}
                <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-md bg-[#C73F50] text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                  {item.category}
                </div>

                {/* Popularity Tag */}
                <div className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[9px] font-bold flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-amber-400" />
                  <span>{item.tag}</span>
                </div>

                {/* Favorite Button */}
                <button
                  onClick={() => toggleLike(item.id)}
                  aria-label="Save to favorites"
                  type="button"
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-gray-600 hover:text-[#C73F50] active:scale-90 shadow-sm transition-all cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isLiked ? "fill-[#C73F50] text-[#C73F50]" : ""
                    }`}
                  />
                </button>
              </div>

              {/* Event Details */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  {/* Date & Time */}
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#C73F50]">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{item.date}</span>
                    <span>•</span>
                    <Clock className="w-3.5 h-3.5 ml-0.5" />
                    <span>{item.time}</span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 line-clamp-1 group-hover:text-[#C73F50] transition-colors font-['Martel_Sans']">
                    {item.title}
                  </h3>

                  {/* Venue */}
                  <div className="flex items-center gap-1 text-xs text-neutral-500 line-clamp-1">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span>{item.venue}</span>
                  </div>
                </div>

                {/* Bottom Bar: Price & CTA */}
                <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-neutral-400">
                      Starts From
                    </div>
                    <div className="text-base sm:text-lg font-black text-[#C73F50] font-['Martel_Sans']">
                      {item.price}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="px-4 py-2 bg-gradient-to-r from-[#421824] to-[#C73F50] hover:opacity-95 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-all active:scale-95 shadow-xs cursor-pointer"
                  >
                    <span>Book</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

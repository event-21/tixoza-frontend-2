"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, MapPin, Sparkles, ChevronRight } from "lucide-react";

interface EventItem {
  id: number;
  category: "SPORTS" | "MUSIC" | "NAVRATRI" | "COMEDY";
  date: string;
  time: string;
  title: string;
  venue: string;
  price: string;
  image: string;
}

const EVENTS_DATA: EventItem[] = [
  // Row 1
  {
    id: 1,
    category: "SPORTS",
    date: "OCT 20, TUE",
    time: "10:00 AM",
    title: "RR vs RCB - IPL 2026",
    venue: "Narendra Modi Stadium, Motera",
    price: "₹1,500",
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: 2,
    category: "MUSIC",
    date: "OCT 25, SAT",
    time: "07:30 PM",
    title: "Alan Walker - Walkerworld India Tour",
    venue: "GMDC Arena, Ahmedabad",
    price: "₹2,999",
    image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800&auto=format&fit=crop",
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
  },
  {
    id: 4,
    category: "COMEDY",
    date: "NOV 02, SUN",
    time: "07:00 PM",
    title: "Zakir Khan Live - Standup Special",
    venue: "Pandit Dindayal Auditorium, Bodakdev",
    price: "₹499",
    image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=800&auto=format&fit=crop",
  },
  // Row 2
  {
    id: 5,
    category: "SPORTS",
    date: "OCT 20, TUE",
    time: "10:00 AM",
    title: "RR vs RCB - IPL 2026",
    venue: "Narendra Modi Stadium, Motera",
    price: "₹1,500",
    image: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: 6,
    category: "MUSIC",
    date: "OCT 25, SAT",
    time: "07:30 PM",
    title: "Alan Walker - Walkerworld India Tour",
    venue: "GMDC Arena, Ahmedabad",
    price: "₹2,999",
    image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: 7,
    category: "NAVRATRI",
    date: "OCT 28, TUE",
    time: "08:00 PM",
    title: "Navratri Grand Garba Mahotsav",
    venue: "Karnavati Club, SG Highway",
    price: "₹799",
    image: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: 8,
    category: "COMEDY",
    date: "NOV 02, SUN",
    time: "07:00 PM",
    title: "Zakir Khan Live - Standup Special",
    venue: "Pandit Dindayal Auditorium, Bodakdev",
    price: "₹499",
    image: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?q=80&w=800&auto=format&fit=crop",
  },
];

export function EventsYouLove() {
  const [likedEvents, setLikedEvents] = useState<number[]>([]);

  const toggleLike = (id: number) => {
    setLikedEvents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif] my-8 sm:my-12">
      
      {/* Header: w-[1240px] h-4 relative */}
      <div className="flex items-center justify-between mb-5 sm:mb-6">
        <div className="flex items-center gap-2">
          <h2 className="text-black text-lg sm:text-xl font-semibold font-['Roboto'] leading-4">
            Event You’ll Love
          </h2>
          <Sparkles className="size-4 text-red-500 fill-red-500" />
        </div>

        <Link
          href="/events"
          className="text-red-500 text-xs font-normal font-['Roboto'] underline leading-3 hover:text-red-700 transition-colors"
        >
          View All Events
        </Link>
      </div>

      {/* Cards Grid: 4 columns on lg/xl, 2 on sm/md, 1 on xs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 xl:gap-[29px] justify-items-center sm:justify-items-stretch">
        {EVENTS_DATA.map((event, index) => {
          const isLiked = likedEvents.includes(event.id * 10 + index);

          return (
            <div
              key={`${event.id}-${index}`}
              className="w-full max-w-[288px] sm:max-w-none sm:w-auto h-80 bg-white rounded-xl shadow-[0px_1px_3px_-1px_rgba(15,23,42,0.03)] shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-200/90 flex flex-col justify-start items-start overflow-hidden transition-all duration-300 hover:shadow-md group"
            >
              {/* Event Image Banner: h-44 (176px) */}
              <div className="self-stretch relative h-44 bg-slate-100 flex flex-col justify-center items-start overflow-hidden shrink-0">
                <img
                  src={event.image}
                  alt={event.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Category Badge */}
                <div className="px-2 py-0.5 left-[10px] top-[10px] absolute bg-red-500 rounded-xs flex flex-col justify-start items-start shadow-2xs">
                  <div className="justify-center text-white text-[10px] font-bold font-['Roboto'] uppercase leading-4 tracking-wide">
                    {event.category}
                  </div>
                </div>

                {/* Favorite Heart Button */}
                <button
                  type="button"
                  onClick={() => toggleLike(event.id * 10 + index)}
                  aria-label="Save event"
                  className="size-7 left-[248px] top-[10px] absolute bg-white/90 rounded-full shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] backdrop-blur-xs flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-all"
                >
                  <Heart
                    className={`size-3.5 transition-colors ${
                      isLiked ? "fill-red-500 text-red-500" : "text-neutral-500"
                    }`}
                  />
                </button>
              </div>

              {/* Event Details */}
              <div className="self-stretch p-4 flex-1 flex flex-col justify-between items-start">
                
                {/* Date & Time */}
                <div className="self-stretch pb-1 flex flex-col justify-start items-start">
                  <div className="self-stretch inline-flex justify-start items-center gap-1.5">
                    <span className="text-red-500 text-xs font-bold font-['Roboto'] leading-4">
                      {event.date}
                    </span>
                    <span className="text-red-500 text-xs font-bold leading-4">•</span>
                    <span className="text-red-500 text-xs font-bold font-['Roboto'] leading-4">
                      {event.time}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <div className="self-stretch flex flex-col justify-start items-start overflow-hidden">
                  <div className="self-stretch text-slate-900 text-sm font-bold font-['Roboto'] leading-5 truncate group-hover:text-red-600 transition-colors">
                    {event.title}
                  </div>
                </div>

                {/* Venue */}
                <div className="self-stretch pt-1 flex flex-col justify-start items-start">
                  <div className="self-stretch inline-flex justify-start items-center gap-1">
                    <MapPin className="w-2.5 h-3 text-neutral-500 shrink-0" />
                    <span className="text-neutral-500 text-xs font-normal font-['Roboto'] leading-4 truncate">
                      {event.venue}
                    </span>
                  </div>
                </div>

                {/* Bottom Bar: Price & Book Now */}
                <div className="self-stretch pt-3.5 border-t border-slate-100 inline-flex justify-between items-center">
                  <div className="flex flex-col justify-start items-start gap-[2.50px]">
                    <span className="text-neutral-500 text-[10px] font-medium font-['Roboto'] uppercase leading-4">
                      FROM
                    </span>
                    <span className="text-red-500 text-sm font-extrabold font-['Roboto'] leading-5">
                      {event.price}
                    </span>
                  </div>

                  <Link
                    href={`/events/${event.id}`}
                    className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 active:scale-95 rounded-lg flex justify-start items-center gap-1 text-red-500 text-xs font-semibold font-['Roboto'] leading-4 transition-all"
                  >
                    <span>Book Now</span>
                    <ChevronRight className="size-3 text-red-500" />
                  </Link>
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}


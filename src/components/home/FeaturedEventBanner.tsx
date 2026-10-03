"use client";

import React, { useState } from "react";
import { MapPin, Calendar, ArrowRight, Armchair, ShieldCheck } from "lucide-react";

const INTERESTED_ATTENDEES = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=120&auto=format&fit=crop",
];

export function FeaturedEventBanner() {
  const [isBooked, setIsBooked] = useState(false);

  return (
    <section
      aria-label="Featured Event Announcement"
      className="w-full my-8 sm:my-12 px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif]"
    >
      {/* Figma Container: Constrained to exact 1240px width centered on all desktop screens */}
      <div className="w-full max-w-[1240px] mx-auto">
        
        {/* DESKTOP EXACT 1240px x 300px FIGMA COMPOSITION (xl:block) */}
        <div className="hidden xl:block relative w-[1240px] h-[300px] rounded-[20px] border border-solid border-[#c73f50] bg-[linear-gradient(159deg,rgba(66,24,36,1)_0%,rgba(199,63,80,1)_100%)] overflow-hidden shadow-md">
          
          {/* 1. Right Peach Background Panel (Figma: left 725px, top 0, width 515px, height 300px) */}
          <div
            className="absolute left-[725px] top-0 h-[300px] w-[515px] rounded-r-[20px] bg-[#fdcfbf]"
            aria-hidden="true"
          />

          {/* 2. Center Tour Visual (Figma: width 441.27px, height 815.6px, top -250px, left 386px, rotate -2.89deg) */}
          <div
            className="absolute left-[386px] -top-[250px] w-[441.27px] h-[815.6px] -rotate-[2.89deg] rounded-[50%] overflow-hidden pointer-events-none z-[1]"
          >
            <img
              src="/home/featured-event.jpg"
              alt="One Piece Live Action / Coldplay Tour Key Art"
              className="w-full h-full object-cover"
              style={{
                transform: "rotate(2.89deg) scale(1.08)",
                objectPosition: "center 40%",
              }}
            />
          </div>

          {/* 3. Left Content Section (Figma: left 28px, top 28px, h 244px, w 346px) */}
          <div className="absolute left-7 top-7 flex h-[244px] w-[346px] flex-col justify-between z-10 text-white">
            <div className="space-y-2">
              <span className="text-white text-base font-normal [font-family:'Roboto',Helvetica] leading-5">
                Featured
              </span>
              <h2 className="w-[342px] text-white text-[34px] font-extrabold [font-family:'Roboto',Helvetica] leading-[38px] tracking-normal">
                Coldplay: Music of the Spheres Tour
              </h2>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <MapPin className="size-4 text-white shrink-0" />
                <span className="text-white text-base font-normal [font-family:'Roboto',Helvetica] leading-4">
                  D.Y. Patil Stadium, Mumbai
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="size-3.5 text-white shrink-0" />
                <time dateTime="2027-01-18" className="text-white text-base font-normal [font-family:'Roboto',Helvetica] leading-4">
                  18 Jan, 2027
                </time>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setIsBooked(!isBooked)}
                className="flex h-10 w-[150px] items-center justify-center gap-2 rounded-[10px] bg-white text-[#421824] hover:bg-rose-50 active:scale-95 transition-all shadow-sm font-['Roboto'] text-base font-bold cursor-pointer"
              >
                <span>{isBooked ? "Booked" : "Book Tickets"}</span>
                <ArrowRight className="size-4 text-[#421824]" />
              </button>
            </div>
          </div>

          {/* 4. Right Section Card 1: 5.4K+ People Interested (Figma: left 924px, top 40px, w 242px, h 130px) */}
          <div className="absolute left-[924px] top-10 h-[130px] w-[242px] rounded-[13px] border border-solid border-[#c73f50] bg-white p-4 flex flex-col justify-between shadow-xs z-10">
            <div>
              <div className="text-[#421824] text-[22px] font-bold [font-family:'Roboto',Helvetica] leading-[22px]">
                5.4K+
              </div>
              <div className="text-black text-sm font-normal [font-family:'Roboto',Helvetica] leading-[14px] mt-1.5">
                People Interested
              </div>
            </div>

            {/* Overlapping Avatars */}
            <div className="flex items-center -space-x-2 pt-1">
              {INTERESTED_ATTENDEES.map((avatar, idx) => (
                <img
                  key={idx}
                  src={avatar}
                  alt={`Interested attendee ${idx + 1}`}
                  className="size-10 rounded-full border-2 border-white object-cover shadow-2xs"
                />
              ))}
            </div>
          </div>

          {/* 5. Right Section Card 2: Booking Benefits (Figma: left 905px, top 184px, w 280px, h 76px) */}
          <div className="absolute left-[905px] top-[184px] h-[76px] w-[280px] rounded-[13px] border border-solid border-[#c73f50] bg-[#feeae2] px-4 flex items-center justify-between z-10 shadow-xs">
            {/* Benefit 1: Best Seats */}
            <div className="flex items-center gap-2">
              <div className="size-10 rounded-[20px] border border-solid border-[#c73f50] bg-white flex items-center justify-center shrink-0">
                <Armchair className="size-5 text-[#c73f50]" />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="text-black text-sm font-bold [font-family:'Roboto',Helvetica]">
                  Best Seats
                </span>
                <span className="text-black text-xs font-normal [font-family:'Roboto',Helvetica]">
                  Available
                </span>
              </div>
            </div>

            {/* Benefit 2: Secure Booking */}
            <div className="flex items-center gap-2">
              <div className="size-10 rounded-[20px] border border-solid border-[#c73f50] bg-white flex items-center justify-center shrink-0">
                <ShieldCheck className="size-5 text-[#c73f50]" />
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="text-black text-sm font-bold [font-family:'Roboto',Helvetica]">
                  Secure
                </span>
                <span className="text-black text-xs font-normal [font-family:'Roboto',Helvetica]">
                  Booking
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* RESPONSIVE MOBILE & TABLET COMPOSITION (hidden on xl) */}
        <div className="block xl:hidden relative w-full rounded-[20px] border border-[#c73f50] bg-[linear-gradient(159deg,rgba(66,24,36,1)_0%,rgba(199,63,80,1)_100%)] overflow-hidden shadow-md p-5 sm:p-7 text-white">
          <div className="space-y-4">
            <span className="text-white text-sm font-normal">Featured</span>
            <h2 className="text-white text-2xl sm:text-3xl font-extrabold leading-tight">
              Coldplay: Music of the Spheres Tour
            </h2>
            
            <div className="space-y-1.5 text-sm sm:text-base">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                <span>D.Y. Patil Stadium, Mumbai</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="size-3.5 shrink-0" />
                <span>18 Jan, 2027</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBooked(!isBooked)}
              className="flex h-10 w-[150px] items-center justify-center gap-2 rounded-[10px] bg-white text-[#421824] font-bold text-base shadow-sm cursor-pointer"
            >
              <span>{isBooked ? "Booked" : "Book Tickets"}</span>
              <ArrowRight className="size-4 text-[#421824]" />
            </button>

            {/* Mobile Social Proof + Benefits */}
            <div className="pt-4 border-t border-white/20 flex flex-col sm:flex-row gap-3">
              <div className="bg-white text-black p-3 rounded-xl flex items-center justify-between gap-3 flex-1">
                <div>
                  <div className="text-[#421824] text-lg font-bold">5.4K+</div>
                  <div className="text-xs text-neutral-600">People Interested</div>
                </div>
                <div className="flex items-center -space-x-1.5">
                  {INTERESTED_ATTENDEES.slice(0, 4).map((avatar, idx) => (
                    <img
                      key={idx}
                      src={avatar}
                      alt=""
                      className="size-7 rounded-full border-2 border-white object-cover"
                    />
                  ))}
                </div>
              </div>

              <div className="bg-[#feeae2] text-black p-3 rounded-xl border border-[#c73f50] flex items-center justify-around gap-2 flex-1">
                <div className="flex items-center gap-2">
                  <div className="size-7 rounded-full bg-white border border-[#c73f50] flex items-center justify-center shrink-0">
                    <Armchair className="size-3.5 text-[#c73f50]" />
                  </div>
                  <div className="text-left text-xs leading-tight">
                    <div className="font-bold">Best Seats</div>
                    <div className="text-[10px]">Available</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="size-7 rounded-full bg-white border border-[#c73f50] flex items-center justify-center shrink-0">
                    <ShieldCheck className="size-3.5 text-[#c73f50]" />
                  </div>
                  <div className="text-left text-xs leading-tight">
                    <div className="font-bold">Secure</div>
                    <div className="text-[10px]">Booking</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}

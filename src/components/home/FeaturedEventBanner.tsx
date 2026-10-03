"use client";

import React, { useState } from "react";
import { MapPin, Calendar, ArrowRight } from "lucide-react";

const INTERESTED_ATTENDEES = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=120&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=120&auto=format&fit=crop",
];

const FEATURED_ART = "/home/Intersect.png";

const BENEFITS = [
  { icon: "/home/best-seats.png", title: "Best Seats", subtitle: "Available" },
  { icon: "/home/secure-booking.png", title: "Secure", subtitle: "Booking" },
];

export function FeaturedEventBanner() {
  const [isBooked, setIsBooked] = useState(false);

  return (
    <section
      aria-label="Featured Event Announcement"
      className="w-full my-8 sm:my-12 xl:mt-[51px] xl:mb-[46px] px-4 sm:px-6 xl:px-0 font-['Roboto',sans-serif]"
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

          {/* 2. Center Tour Visual: Figma "Intersect" export, already masked to the tilted ellipse.
              Sits at x 399 / y 0 of the banner's outer box (offsets below are from the padding box). */}
          <img
            src={FEATURED_ART}
            alt="Coldplay: Music of the Spheres Tour key art"
            className="absolute left-[398px] -top-px w-[446px] h-[300px] max-w-none pointer-events-none z-[1]"
          />

          {/* 3. Left Content Section */}
          <div className="absolute left-[27px] top-[26px] flex w-[346px] flex-col items-start z-10 text-white">
            <span className="text-white text-base font-normal leading-5">
              Featured
            </span>
            <h2 className="mt-[18px] w-[342px] text-white text-[34px] font-extrabold leading-[40px] tracking-normal">
              Coldplay: Music of the Spheres Tour
            </h2>

            <div className="mt-[17px] flex h-5 items-center gap-2.5">
              <MapPin className="size-4 text-white shrink-0" />
              <span className="text-white text-base font-normal leading-5">
                D.Y. Patil Stadium, Mumbai
              </span>
            </div>

            <div className="mt-[14px] flex h-5 items-center gap-2.5">
              <Calendar className="size-4 text-white shrink-0" />
              <time dateTime="2027-01-18" className="text-white text-base font-normal leading-5">
                18 Jan, 2027
              </time>
            </div>

            <button
              type="button"
              onClick={() => setIsBooked(!isBooked)}
              className="mt-4 flex h-10 w-[150px] items-center justify-center gap-2 rounded-[10px] bg-white text-brand-deep hover:bg-rose-50 active:scale-95 transition-all shadow-sm text-base font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            >
              <span>{isBooked ? "Booked" : "Book Tickets"}</span>
              <ArrowRight className="size-5 text-brand-deep" />
            </button>
          </div>

          {/* 4. Right Section Card 1: 5.4K+ People Interested */}
          <div className="absolute left-[923px] top-[38px] h-[131px] w-[243px] rounded-[13px] border border-solid border-[#c73f50] bg-white pl-[33px] pr-4 pt-5 flex flex-col items-start shadow-xs z-10">
            <div className="text-brand-deep text-[22px] font-bold leading-[22px]">
              5.4K+
            </div>
            <div className="text-black text-sm font-normal leading-[14px] mt-1">
              People Interested
            </div>

            {/* Overlapping Avatars */}
            <div className="flex items-center -space-x-1.5 mt-2.5">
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

          {/* 5. Right Section Card 2: Booking Benefits */}
          <div className="absolute left-[904px] top-[182px] h-[77px] w-[281px] rounded-[13px] border border-solid border-[#c73f50] bg-[#feeae2] px-6 flex items-center justify-between z-10 shadow-xs">
            {BENEFITS.map((benefit) => (
              <div key={benefit.title} className="flex items-center gap-2.5">
                <div className="size-10 rounded-full border border-solid border-[#c73f50] bg-white flex items-center justify-center shrink-0">
                  <img src={benefit.icon} alt="" className="size-[26px] object-contain" />
                </div>
                <div className="flex flex-col text-left leading-tight">
                  <span className="text-black text-sm font-bold">{benefit.title}</span>
                  <span className="text-black text-xs font-normal">{benefit.subtitle}</span>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* RESPONSIVE MOBILE & TABLET COMPOSITION (hidden on xl) */}
        <div className="block xl:hidden relative w-full rounded-[20px] border border-[#c73f50] bg-[linear-gradient(159deg,rgba(66,24,36,1)_0%,rgba(199,63,80,1)_100%)] overflow-hidden shadow-md text-white md:flex">
          {/* Key art: full-bleed on top for phones, side panel on tablets */}
          <div className="relative w-full aspect-[3/2] md:aspect-auto md:w-[42%] md:order-2 shrink-0 overflow-hidden">
            <img
              src={FEATURED_ART}
              alt="Coldplay: Music of the Spheres Tour key art"
              // The export's left/right edges are transparent ellipse curves; zoom slightly
              // (biased right of centre) so a rectangular crop never shows them.
              className="absolute inset-0 w-full h-full object-cover scale-[1.2] origin-[55%_50%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#421824]/70 via-transparent to-transparent md:bg-gradient-to-r md:from-[#5a1f2d]/60" />
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-deep md:hidden">
              Featured
            </span>
          </div>

          <div className="flex-1 space-y-4 p-5 sm:p-7">
            <span className="hidden md:inline text-white text-sm font-normal">Featured</span>
            <h2 className="text-white text-2xl sm:text-3xl font-extrabold leading-tight">
              Coldplay: Music of the Spheres Tour
            </h2>

            <div className="space-y-1.5 text-sm sm:text-base">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                <span>D.Y. Patil Stadium, Mumbai</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="size-4 shrink-0" />
                <span>18 Jan, 2027</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBooked(!isBooked)}
              className="flex h-11 w-full sm:w-[150px] sm:h-10 items-center justify-center gap-2 rounded-[10px] bg-white text-brand-deep font-bold text-base shadow-sm cursor-pointer active:scale-[0.98] transition-transform"
            >
              <span>{isBooked ? "Booked" : "Book Tickets"}</span>
              <ArrowRight className="size-5 text-brand-deep" />
            </button>

            {/* Mobile Social Proof + Benefits */}
            <div className="pt-4 border-t border-white/20 flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3">
              <div className="bg-white text-black p-3 rounded-xl flex items-center justify-between gap-3 flex-1">
                <div>
                  <div className="text-brand-deep text-lg font-bold">5.4K+</div>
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
                {BENEFITS.map((benefit) => (
                  <div key={benefit.title} className="flex items-center gap-2">
                    <div className="size-8 rounded-full bg-white border border-[#c73f50] flex items-center justify-center shrink-0">
                      <img src={benefit.icon} alt="" className="size-5 object-contain" />
                    </div>
                    <div className="text-left text-xs leading-tight">
                      <div className="font-bold">{benefit.title}</div>
                      <div className="text-[10px]">{benefit.subtitle}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
}

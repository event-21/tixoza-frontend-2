"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Calendar, ArrowRight } from "lucide-react";
import { formatLongDate, formatPrice, type EventCardData } from "@/data/events";

const BENEFITS = [
  { icon: "/home/best-seats.png", title: "Best Seats", subtitle: "Available" },
  { icon: "/home/secure-booking.png", title: "Secure", subtitle: "Booking" },
];

const priceLabel = (price: number | null) => (price === null ? "Coming soon" : price > 0 ? formatPrice(price) : "Free");

/** "5.4K+" from 5,412; small counts stay exact. */
const interestLabel = (n: number) =>
  n < 1000 ? n.toLocaleString("en-IN") : `${new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n)}+`;

/** The design's image band: gently curved left and right edges (measured from the Figma export, in a 450×300 box). */
const BAND_CLIP = "path('M38 0 L439 0 C448 70 454 170 419 300 L3 300 L1 230 C1 170 14 80 38 0 Z')";

/**
 * Top card: how many people viewed the event (its unique visitors), or the starting price while there's no count.
 * The avatar strip is decorative artwork from the design, not the actual visitors.
 */
function InterestCard({ interested, price, compact }: { interested: number | null; price: number | null; compact?: boolean }) {
  if (interested && interested > 0) {
    return (
      <>
        <div className={compact ? "text-lg font-bold leading-6 text-brand-deep" : "text-[22px] font-bold leading-[26px] text-brand-deep"}>{interestLabel(interested)}</div>
        <div className={compact ? "text-xs leading-4 text-black" : "mt-0.5 text-sm leading-[18px] text-black"}>
          {interested === 1 ? "Person Interested" : "People Interested"}
        </div>
        <img src="/home/interested-avatars.png" alt="" className={compact ? "mt-2 h-7 w-auto" : "mt-[9px] h-[43px] w-auto -ml-[3px]"} />
      </>
    );
  }
  return (
    <>
      <div className={compact ? "text-xs text-neutral-600" : "text-black text-sm font-normal leading-[14px]"}>Tickets from</div>
      <div className={compact ? "text-brand-deep text-lg font-bold" : "text-brand-deep text-[22px] font-bold leading-[22px] mt-2"}>{priceLabel(price)}</div>
    </>
  );
}

/** The top featured event from the API; nothing renders when there isn't one. */
export function FeaturedEventBanner({ event, interested = null }: { event: EventCardData | null; interested?: number | null }) {
  if (!event) return null;
  const href = `/events/${event.id}`;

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

          {/* 2. Center Tour Visual: the event's poster, clipped to the design's curved band. */}
          <img
            src={event.image}
            alt={event.title}
            style={{ clipPath: BAND_CLIP }}
            className="absolute left-[398px] top-0 w-[450px] h-[300px] max-w-none object-cover pointer-events-none z-[1]"
          />

          {/* 3. Left Content Section */}
          <div className="absolute left-[27px] top-[26px] flex w-[346px] flex-col items-start z-10 text-white">
            <span className="text-white text-base font-normal leading-5">
              Featured
            </span>
            <h2 className="mt-[18px] w-[342px] line-clamp-2 text-white text-[34px] font-bold leading-[40px] tracking-normal">
              {event.title}
            </h2>

            <div className="mt-[17px] flex h-5 items-center gap-2.5">
              <MapPin className="size-4 text-white shrink-0" />
              <span className="truncate text-white text-base font-normal leading-5">
                {event.venue}
              </span>
            </div>

            <div className="mt-[14px] flex h-5 items-center gap-2.5">
              <Calendar className="size-4 text-white shrink-0" />
              <time dateTime={event.startsAt} className="text-white text-base font-normal leading-5">
                {formatLongDate(event.startsAt)}
              </time>
            </div>

            <Link
              href={href}
              className="mt-4 flex h-10 w-[150px] items-center justify-center gap-2 rounded-[10px] bg-white text-brand-deep hover:bg-rose-50 active:scale-95 transition-all shadow-sm text-base font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            >
              <span>Book Tickets</span>
              <ArrowRight className="size-5 text-brand-deep" />
            </Link>
          </div>

          {/* 4. Right Section Card 1: people interested */}
          <div className="absolute left-[923px] top-[40px] h-[130px] w-[243px] rounded-[13px] border border-solid border-[#c73f50] bg-white pl-[34px] pr-4 flex flex-col items-start justify-center shadow-xs z-10">
            <InterestCard interested={interested} price={event.price} />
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
            <img src={event.image} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#421824]/70 via-transparent to-transparent md:bg-gradient-to-r md:from-[#5a1f2d]/60" />
            <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-deep md:hidden">
              Featured
            </span>
          </div>

          <div className="flex-1 space-y-4 p-5 sm:p-7">
            <span className="hidden md:inline text-white text-sm font-normal">Featured</span>
            <h2 className="text-white text-2xl sm:text-3xl font-extrabold leading-tight">
              {event.title}
            </h2>

            <div className="space-y-1.5 text-sm sm:text-base">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" />
                <span>{event.venue}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="size-4 shrink-0" />
                <span>{formatLongDate(event.startsAt)}</span>
              </div>
            </div>

            <Link
              href={href}
              className="flex h-11 w-full sm:w-[150px] sm:h-10 items-center justify-center gap-2 rounded-[10px] bg-white text-brand-deep font-bold text-base shadow-sm cursor-pointer active:scale-[0.98] transition-transform"
            >
              <span>Book Tickets</span>
              <ArrowRight className="size-5 text-brand-deep" />
            </Link>

            {/* Mobile Price + Benefits */}
            <div className="pt-4 border-t border-white/20 flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3">
              <div className="bg-white text-black p-3 rounded-xl flex flex-col justify-center items-start flex-1">
                <InterestCard interested={interested} price={event.price} compact />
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

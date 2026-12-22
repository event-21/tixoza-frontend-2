"use client";

import React, { useState } from "react";
import { ChartColumn, Clock, QrCode, Target, Users, Zap } from "lucide-react";

// These cards share a light pink base; the red layer fades in on the active one.
const CARD =
  "group relative isolate overflow-hidden rounded-[20px] bg-[linear-gradient(100deg,var(--color-hex-ffe3e7)_0%,var(--color-hex-fff0f0)_100%)] before:absolute before:inset-0 before:-z-10 before:bg-[linear-gradient(180deg,var(--color-hex-c2404f)_0%,#8C173A_100%)] before:opacity-0 before:transition-opacity before:duration-300 before:content-[''] data-[active=true]:before:opacity-100";
const ICON = "grid size-12 shrink-0 place-items-center rounded-xl bg-surface shadow-[0_2px_6px_-3px_rgba(199,63,80,0.3)]";
const TITLE = "text-[20px] font-semibold leading-7 text-hex-2a1218 transition-colors duration-300 group-data-[active=true]:text-white";
const TEXT = "text-[15px] leading-[25px] text-hex-55484c transition-colors duration-300 group-data-[active=true]:text-white/90";

const SMALL_FEATURES = [
  { icon: QrCode, title: "QR Code Scanning", text: "Seamless check-in experience with QR code scanning on any phone at the gate." },
  { icon: Users, title: "Audience Building", text: "Grow your fan base with a public organizer page and shareable event links." },
  { icon: Target, title: "Sales Optimization", text: "Sales trends and check-in stats to help you maximize ticket sales and event success." },
];

/** Organizer page features. One of the five pink cards is always active: the first, then whichever was last hovered or tapped. */
export function FeatureCards() {
  const [active, setActive] = useState("Real-time Analytics");

  const activate = (title: string) => ({
    "data-active": active === title,
    // Mouse only: on touch this also fires while scrolling, so there a tap (click) picks the card.
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") setActive(title);
    },
    onClick: () => setActive(title),
  });

  return (
    <>
      <div className="mt-8 grid gap-3 sm:mt-[46px] sm:gap-5 lg:grid-cols-[758fr_420fr]">
        <div {...activate("Real-time Analytics")} className={`${CARD} flex flex-col p-5 sm:p-7 lg:px-[43px] lg:py-[38px]`}>
          {/* Title next to its icon on every screen size. */}
          <div className="flex items-center gap-4 lg:gap-5">
            <span className={`${ICON} lg:size-14`}>
              <ChartColumn className="size-6 text-brand-accent" aria-hidden="true" />
            </span>
            <h3 className={`${TITLE} sm:text-[26px] sm:leading-8 lg:text-[28px]`}>Real-time Analytics</h3>
          </div>
          <p className={`${TEXT} mt-3.5 max-w-[590px] sm:text-[17px] sm:leading-[28px]`}>
            Track ticket sales, revenue, and attendee insights with powerful dashboard analytics.
          </p>
        </div>
        <div {...activate("Fast Payouts")} className={`${CARD} flex flex-col p-5 sm:p-7 lg:px-[43px] lg:py-[38px]`}>
          <div className="flex items-center gap-4 lg:gap-5">
            <span className={`${ICON} lg:size-14`}>
              <Zap className="size-6 text-brand-accent" aria-hidden="true" />
            </span>
            <h3 className={`${TITLE} sm:text-[26px] sm:leading-8 lg:text-[28px]`}>Fast Payouts</h3>
          </div>
          <p className={`${TEXT} mt-3.5`}>Withdraw your earnings to your bank once your event ends. No complex procedures.</p>
        </div>
      </div>

      {/* Every card has the same shape: icon and title on one line, the text full width under them, so icons,
          titles and text line up. Three columns from lg. */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-5 sm:gap-5 lg:mt-[22px] lg:grid-cols-3 lg:gap-[22px]">
        {SMALL_FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} {...activate(title)} className={`${CARD} p-5 sm:p-7 lg:p-[34px]`}>
            <div className="flex items-center gap-4">
              <span className={`${ICON} lg:size-14`}>
                <Icon className="size-6 text-brand-accent" aria-hidden="true" />
              </span>
              <h3 className={`${TITLE} sm:text-[22px]`}>{title}</h3>
            </div>
            <p className={`${TEXT} mt-3.5 lg:mt-4`}>{text}</p>
          </div>
        ))}
      </div>

      {/* Below lg: icon and title on one line, text under both (like the cards above). lg: icon on the left of both.
          Keeps its own dark color and never takes part in the active state. */}
      <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3.5 rounded-[20px] bg-[#431824] p-5 text-white sm:mt-5 sm:p-7 lg:mt-[22px] lg:gap-x-5 lg:gap-y-1.5 lg:p-6 lg:min-h-[134px] lg:px-[43px]">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#5A2533] lg:row-span-2 lg:size-[63px]">
          <Clock className="size-6 text-hex-e9a3ae dark:text-[#e9a3ae] lg:size-7" aria-hidden="true" />
        </span>
        <h3 className="text-[20px] font-semibold leading-7 sm:text-[26px] sm:leading-8 lg:self-end">Quick Setup</h3>
        <p className="col-span-2 text-[15px] leading-[25px] text-white/85 lg:col-span-1 lg:col-start-2 lg:self-start lg:leading-6">
          Create and publish your event in under 5 minutes with our intuitive builder.
        </p>
      </div>
    </>
  );
}

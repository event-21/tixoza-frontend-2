import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  CircleCheck,
  Megaphone,
  Palette,
  Sparkle,
  Wallet,
} from "lucide-react";
import { getPlatformStats } from "@/lib/api/platform";
import { FeatureCards } from "./FeatureCards";
import { StartHostingButton } from "./StartHostingButton";

const CONTAINER = "mx-auto w-full max-w-[1232px] px-4 sm:px-8 xl:px-4";
const SECTION_TITLE = "text-[28px] font-bold leading-9 tracking-[-0.01em] text-hex-171513 sm:text-[38px] sm:leading-[48px]";
const SECTION_SUB = "mt-2.5 text-[15px] leading-6 text-body";
const PRIMARY_BUTTON =
  "inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-brand-accent dark:bg-[#c73f50] px-8 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(199,63,80,0.7)] transition-colors hover:bg-hex-b23546";

const STEPS = [
  { icon: CalendarPlus, title: "Create Your Event", text: "Add event details, upload images, set ticket prices and descriptions." },
  { icon: Palette, title: "Customize & Publish", text: "Add your poster, gallery, highlights and policies, then submit for review." },
  { icon: Megaphone, title: "Promote & Sell", text: "Share your event link across social media and watch ticket sales grow." },
  { icon: Wallet, title: "Host & Earn", text: "Use QR check-ins for seamless entry and withdraw your earnings to your bank." },
];

const PRICING_POINTS = [
  "Zero setup fees – start free",
  "Mobile-optimized event pages",
  "Integrated social promotion",
  "Secure QR tickets for every order",
  "Your own organizer profile page",
];

/** Decoration for this page: it still renders without it. */
async function loadFacts() {
  const stats = await getPlatformStats().catch(() => null);
  return { organizers: stats?.total_organizers ?? null };
}

/** The headline fee on this page, set by the business (not read from the fee tiers). */
const HEADLINE_FEE = "0%";

export async function OrganizerLanding() {
  const { organizers } = await loadFacts();

  return (
    <div className="w-full bg-hex-fefcfb font-['Roboto',sans-serif]">
      {/* Hero */}
      <section className="bg-[linear-gradient(180deg,var(--color-hex-fef2f2)_0%,var(--color-hex-fff6f6)_55%,var(--color-hex-fefcfb)_100%)] pb-8 pt-6 sm:pb-[88px] sm:pt-[72px]">
        <div className={`${CONTAINER} flex flex-col items-center text-center`}>
          {/* A small count reads as weak proof, so below a meaningful number the badge states the offer instead. */}
          {organizers && organizers >= 50 ? (
            <span className="inline-flex h-8 items-center gap-2 rounded-full border border-hex-fbe3ea bg-surface px-4 text-[13px] font-medium text-hex-8c1d3a shadow-[0_2px_8px_-4px_rgba(199,63,80,0.25)]">
              <Sparkle className="size-3.5 fill-brand-accent text-brand-accent" aria-hidden="true" />
              Trusted by {organizers}+ Organizers
            </span>
          ) : (
            <span className="inline-flex h-8 items-center gap-2 rounded-full border border-hex-fbe3ea bg-surface px-4 text-[13px] font-medium text-hex-8c1d3a shadow-[0_2px_8px_-4px_rgba(199,63,80,0.25)]">
              <Sparkle className="size-3.5 fill-brand-accent text-brand-accent" aria-hidden="true" />
              Zero setup fees · Free events stay free
            </span>
          )}
          <h1 className="mt-3.5 text-[33px] font-bold leading-[40px] tracking-[-0.02em] text-hex-171513 sm:mt-[22px] sm:text-[56px] sm:leading-[66px] lg:text-[64px] lg:leading-[78px]">
            <span className="text-brand-accent">Host Events</span> That People Love
          </h1>
          <p className="mt-3 max-w-[640px] text-[15px] leading-6 text-body sm:mt-[18px] sm:text-[18px] sm:leading-[29px]">
            Create, promote, and manage amazing events with our all-in-one platform.
            <br className="hidden sm:block" /> Built for the next generation of event creators.
          </p>
          <StartHostingButton autoOpen label="Create Your Event" className={`${PRIMARY_BUTTON} mt-5 sm:mt-[30px]`} />
        </div>

        <div className={`${CONTAINER} mt-7 sm:mt-[69px]`}>
          <img
            src="/organizer/host-events-hero.webp"
            alt="A crowd in front of a lit concert stage hosted on TixOza"
            className="aspect-[16/10] w-full sm:aspect-[1200/357] rounded-[22px] object-cover shadow-[0_24px_40px_-24px_rgba(66,24,36,0.55)]"
          />
        </div>
      </section>

      {/* Features */}
      <section className={`${CONTAINER} pt-6 sm:pt-[60px]`}>
        <div className="text-center">
          <h2 className={SECTION_TITLE}>Everything You Need to Succeed</h2>
          <p className={SECTION_SUB}>Professional tools that make hosting events easy, profitable, and fun.</p>
        </div>

        <FeatureCards />
      </section>

      {/* How it works */}
      <section className="mt-16 bg-surface pb-12 pt-12 sm:mt-[76px] sm:pb-[70px] sm:pt-[70px]">
        <div className={CONTAINER}>
          <div className="text-center">
            <h2 className={SECTION_TITLE}>How It Works</h2>
            <p className={SECTION_SUB}>Get your event live in just 4 simple steps</p>
          </div>
          <ol className="relative mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-[42px] sm:gap-10 lg:grid-cols-4 lg:gap-0">
            {/* Connector from the first to the last circle centre */}
            <span
              className="absolute left-[12.5%] right-[12.5%] top-10 hidden h-0.5 bg-[linear-gradient(90deg,var(--color-hex-f3d6dc)_0%,var(--color-hex-dc8593)_55%,var(--color-brand-accent)_100%)] lg:block"
              aria-hidden="true"
            />
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative flex flex-col items-center px-1 text-center sm:px-4">
                <span className="grid size-16 place-items-center rounded-full border-[3px] border-brand-accent bg-surface sm:size-20">
                  <span className="grid size-[48px] place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] sm:size-[62px]">
                    <Icon className="size-5 text-white sm:size-6" aria-hidden="true" />
                  </span>
                </span>
                <span className="mt-4 text-[11px] font-bold tracking-[0.16em] text-brand-accent sm:mt-[22px]">STEP {String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-[16px] font-semibold leading-5 text-hex-171513 sm:mt-3 sm:text-[19px] sm:leading-6">{title}</h3>
                <p className="mt-2 max-w-[240px] text-[13px] leading-5 text-body sm:mt-3 sm:text-[13.5px] sm:leading-[23px]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Pricing */}
      <section className={`${CONTAINER} pb-16 pt-10 sm:pb-[74px] sm:pt-[60px]`}>
        <div className="text-center">
          <h2 className={SECTION_TITLE}>Simple, Transparent Pricing</h2>
          <p className={SECTION_SUB}>Only pay when you sell tickets. No hidden fees.</p>
        </div>

        <div className="mt-8 flex flex-col gap-7 rounded-[24px] bg-surface p-7 shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] sm:mt-[50px] lg:min-h-[262px] lg:flex-row lg:items-center lg:gap-0 lg:px-[56px] lg:py-0">
          <div className="lg:w-[160px] lg:self-stretch lg:border-r lg:border-hex-eee6e8 lg:py-[46px]">
            {/* Fixed headline figure; the full fee table is on the pricing page. */}
            <div className="text-sm font-medium text-body">Starting at</div>
            <div className="text-[80px] font-bold leading-[88px] tracking-[-0.03em] text-brand-accent">{HEADLINE_FEE}</div>
            <div className="mt-1 text-sm leading-5 text-hex-2b2b2b">per ticket sold, no fixed fee</div>
            <Link href="/organizer/pricing" className="-my-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-accent hover:text-brand-deep">
              See full pricing <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ul className="grid flex-1 gap-x-[46px] gap-y-[14px] sm:grid-cols-2 lg:grid-flow-col lg:grid-cols-[auto_auto] lg:grid-rows-3 lg:justify-start lg:pl-[50px]">
            {PRICING_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-[15px] leading-6 text-hex-2b2b2b">
                <CircleCheck className="size-[18px] shrink-0 text-brand-accent" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>

          <StartHostingButton label="Start Selling Tickets" className={`${PRIMARY_BUTTON} h-[55px] w-full shrink-0 sm:w-auto lg:px-[34px]`} />
        </div>
      </section>
    </div>
  );
}


import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  ChartColumn,
  CircleCheck,
  Clock,
  Megaphone,
  Palette,
  QrCode,
  Sparkle,
  Target,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { getPlatformFeeTiers, getPlatformStats } from "@/lib/api/platform";
import { StartHostingButton } from "./StartHostingButton";

const CONTAINER = "mx-auto w-full max-w-[1232px] px-4 sm:px-8 xl:px-4";
const SECTION_TITLE = "text-[28px] font-bold leading-9 tracking-[-0.01em] text-[#171513] sm:text-[38px] sm:leading-[48px]";
const SECTION_SUB = "mt-2.5 text-[15px] leading-6 text-[#6C6C6C]";
const PRIMARY_BUTTON =
  "inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-brand-accent px-8 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(199,63,80,0.7)] transition-colors hover:bg-[#b23546]";

const SMALL_FEATURES = [
  { icon: QrCode, title: "QR Code Scanning", text: "Seamless check-in experience with QR code scanning on any phone at the gate." },
  { icon: Users, title: "Audience Building", text: "Grow your fan base with a public organizer page and shareable event links." },
  { icon: Target, title: "Sales Optimization", text: "Sales trends and check-in stats to help you maximize ticket sales and event success." },
];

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

/** Both calls are decoration for this page: it still renders without them. */
async function loadFacts() {
  const [stats, tiers] = await Promise.all([getPlatformStats().catch(() => null), getPlatformFeeTiers().catch(() => null)]);
  const lowest = tiers?.length ? Math.min(...tiers.map((t) => Number(t.percentage))) : null;
  return { organizers: stats?.total_organizers ?? null, lowestFee: lowest !== null && Number.isFinite(lowest) ? lowest : null };
}

export async function OrganizerLanding() {
  const { organizers, lowestFee } = await loadFacts();

  return (
    <div className="w-full bg-[#FEFCFB] font-['Roboto',sans-serif]">
      {/* Hero */}
      <section className="bg-[linear-gradient(180deg,#FEF2F2_0%,#FFF6F6_55%,#FEFCFB_100%)] pb-8 pt-6 sm:pb-[88px] sm:pt-[72px]">
        <div className={`${CONTAINER} flex flex-col items-center text-center`}>
          {/* A small count reads as weak proof, so below a meaningful number the badge states the offer instead. */}
          {organizers && organizers >= 50 ? (
            <span className="inline-flex h-8 items-center gap-2 rounded-full border border-[#FBE3EA] bg-white px-4 text-[13px] font-medium text-[#8C1D3A] shadow-[0_2px_8px_-4px_rgba(199,63,80,0.25)]">
              <Sparkle className="size-3.5 fill-brand-accent text-brand-accent" aria-hidden="true" />
              Trusted by {organizers}+ Organizers
            </span>
          ) : (
            <span className="inline-flex h-8 items-center gap-2 rounded-full border border-[#FBE3EA] bg-white px-4 text-[13px] font-medium text-[#8C1D3A] shadow-[0_2px_8px_-4px_rgba(199,63,80,0.25)]">
              <Sparkle className="size-3.5 fill-brand-accent text-brand-accent" aria-hidden="true" />
              Zero setup fees · Free events stay free
            </span>
          )}
          <h1 className="mt-3.5 text-[33px] font-bold leading-[40px] tracking-[-0.02em] text-[#171513] sm:mt-[22px] sm:text-[56px] sm:leading-[66px] lg:text-[64px] lg:leading-[78px]">
            <span className="text-brand-accent">Host Events</span> That People Love
          </h1>
          <p className="mt-3 max-w-[640px] text-[15px] leading-6 text-[#6C6C6C] sm:mt-[18px] sm:text-[18px] sm:leading-[29px]">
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

        <div className="mt-8 grid gap-3 sm:mt-[46px] sm:gap-5 lg:grid-cols-[758fr_420fr]">
          <div className="flex flex-col rounded-[20px] bg-[linear-gradient(100deg,#FFE3E7_0%,#FFF0F0_100%)] p-5 sm:p-7 lg:min-h-[248px] lg:px-[43px] lg:pb-[34px] lg:pt-[43px]">
            {/* Phones: title next to the icon (one line instead of two); desktop keeps the stacked design. */}
            <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-0">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white shadow-[0_2px_6px_-3px_rgba(199,63,80,0.3)] lg:size-14">
                <ChartColumn className="size-6 text-brand-accent" aria-hidden="true" />
              </span>
              <h3 className="text-[20px] font-semibold leading-7 text-[#2A1218] sm:text-[26px] sm:leading-8 lg:mt-[18px] lg:text-[28px]">Real-time Analytics</h3>
            </div>
            <p className="mt-3.5 max-w-[590px] text-[15px] leading-[25px] text-[#55484C] sm:text-[17px] sm:leading-[28px]">
              Track ticket sales, revenue, and attendee insights with powerful dashboard analytics.
            </p>
          </div>
          <div className="flex flex-col rounded-[20px] bg-[linear-gradient(180deg,#C2404F_0%,#8C173A_100%)] p-5 text-white sm:p-7 lg:min-h-[248px] lg:px-[43px] lg:pb-[34px] lg:pt-[43px]">
            <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-0">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white lg:size-14">
                <Zap className="size-6 text-brand-accent" aria-hidden="true" />
              </span>
              <h3 className="text-[20px] font-semibold leading-7 sm:text-[26px] sm:leading-8 lg:mt-[18px] lg:text-[28px]">Fast Payouts</h3>
            </div>
            <p className="mt-3.5 text-[15px] leading-[25px] text-white/90">
              Withdraw your earnings to your bank once your event ends. No complex procedures.
            </p>
          </div>
        </div>

        {/* Below lg every card has the same shape: icon and title on one line, the text full width under them, so
            icons, titles and text line up down the page. (Three cards in two columns also left one alone.) lg: the
            three stacked cards of the design. */}
        <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-5 sm:gap-5 lg:mt-[22px] lg:grid-cols-3 lg:gap-[22px]">
          {SMALL_FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-[20px] border border-[#F4ECEE] bg-white p-[19px] sm:p-[27px] lg:min-h-[260px] lg:px-[37px] lg:pt-[37px]">
              <div className="flex items-center gap-4 lg:block">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#FFE7EA] lg:size-14">
                  <Icon className="size-6 text-brand-accent" aria-hidden="true" />
                </span>
                <h3 className="text-[20px] font-semibold leading-7 text-[#171513] sm:text-[22px] lg:mt-[25px]">{title}</h3>
              </div>
              <p className="mt-3.5 text-[15px] leading-[25px] text-[#6C6C6C] lg:mt-4">{text}</p>
            </div>
          ))}
        </div>

        {/* Below lg: icon and title on one line, text under both (like the cards above). lg: icon on the left of both. */}
        <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3.5 rounded-[20px] bg-[#431824] p-5 text-white sm:mt-5 sm:p-7 lg:mt-[22px] lg:gap-x-5 lg:gap-y-1.5 lg:p-6 lg:min-h-[134px] lg:px-[43px]">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#5A2533] lg:row-span-2 lg:size-[63px]">
            <Clock className="size-6 text-[#E9A3AE] lg:size-7" aria-hidden="true" />
          </span>
          <h3 className="text-[20px] font-semibold leading-7 sm:text-[26px] sm:leading-8 lg:self-end">Quick Setup</h3>
          <p className="col-span-2 text-[15px] leading-[25px] text-white/85 lg:col-span-1 lg:col-start-2 lg:self-start lg:leading-6">
            Create and publish your event in under 5 minutes with our intuitive builder.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="mt-16 bg-white pb-12 pt-12 sm:mt-[76px] sm:pb-[70px] sm:pt-[70px]">
        <div className={CONTAINER}>
          <div className="text-center">
            <h2 className={SECTION_TITLE}>How It Works</h2>
            <p className={SECTION_SUB}>Get your event live in just 4 simple steps</p>
          </div>
          <ol className="relative mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-[42px] sm:gap-10 lg:grid-cols-4 lg:gap-0">
            {/* Connector from the first to the last circle centre */}
            <span
              className="absolute left-[12.5%] right-[12.5%] top-10 hidden h-0.5 bg-[linear-gradient(90deg,#F3D6DC_0%,#DC8593_55%,#C73F50_100%)] lg:block"
              aria-hidden="true"
            />
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="relative flex flex-col items-center px-1 text-center sm:px-4">
                <span className="grid size-16 place-items-center rounded-full border-[3px] border-brand-accent bg-white sm:size-20">
                  <span className="grid size-[48px] place-items-center rounded-full bg-brand-accent sm:size-[62px]">
                    <Icon className="size-5 text-white sm:size-6" aria-hidden="true" />
                  </span>
                </span>
                <span className="mt-4 text-[11px] font-bold tracking-[0.16em] text-brand-accent sm:mt-[22px]">STEP {String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-[16px] font-semibold leading-5 text-[#171513] sm:mt-3 sm:text-[19px] sm:leading-6">{title}</h3>
                <p className="mt-2 max-w-[240px] text-[13px] leading-5 text-[#6C6C6C] sm:mt-3 sm:text-[13.5px] sm:leading-[23px]">{text}</p>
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

        <div className="mt-8 flex flex-col gap-7 rounded-[24px] bg-white p-7 shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] sm:mt-[50px] lg:min-h-[262px] lg:flex-row lg:items-center lg:gap-0 lg:px-[56px] lg:py-0">
          <div className="lg:w-[160px] lg:self-stretch lg:border-r lg:border-[#EEE6E8] lg:py-[46px]">
            {/* The lowest band of the live fee tiers; the full table is on the pricing page. */}
            <div className="text-sm font-medium text-[#6C6C6C]">Starting at</div>
            <div className="text-[80px] font-bold leading-[88px] tracking-[-0.03em] text-brand-accent">{lowestFee !== null ? `${lowestFee}%` : "—"}</div>
            <div className="mt-1 text-sm leading-5 text-[#2B2B2B]">per ticket sold, no fixed fee</div>
            <Link href="/organizer/pricing" className="-my-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-accent hover:text-brand-deep">
              See full pricing <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ul className="grid flex-1 gap-x-[46px] gap-y-[14px] sm:grid-cols-2 lg:grid-flow-col lg:grid-cols-[auto_auto] lg:grid-rows-3 lg:justify-start lg:pl-[50px]">
            {PRICING_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2.5 text-[15px] leading-6 text-[#2B2B2B]">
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


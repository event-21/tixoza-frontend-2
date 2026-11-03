import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarCog,
  CalendarPlus,
  ChevronRight,
  ListChecks,
  MapPin,
  QrCode,
  Rocket,
  ScanQrCode,
  Tag,
  Ticket,
  Users,
} from "lucide-react";

/** Organizer onboarding lives outside this site; until its URL is decided, "Start Hosting" opens a mail to support. */
export const ORGANIZER_SIGNUP_HREF = "mailto:support@tixoza.com?subject=I%20want%20to%20host%20an%20event%20on%20TixOza";

// Placeholders until the Figma assets are dropped into public/.
const CONCERT_IMAGE =
  "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?q=80&w=700&auto=format&fit=crop";
const WORKSHOP_IMAGE =
  "https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?q=80&w=700&auto=format&fit=crop";

const CONTAINER = "w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px]";

const CAPABILITIES = [
  {
    icon: CalendarPlus,
    title: "Create and Publish Events",
    text: "Set up your event and present its details to potential attendees.",
    link: "Seamless setup",
  },
  {
    icon: Banknote,
    title: "Sell Tickets Online",
    text: "Offer tickets through the Tixoza event-ticketing experience.",
    link: "Secure checkout",
  },
  {
    icon: Users,
    title: "Manage Orders and Attendees",
    text: "Organize ticket orders and attendee information in one place.",
    link: "Unified roster",
  },
  {
    icon: ScanQrCode,
    title: "Simplify Event Entry",
    text: "Use QR-based ticket check-in to help manage entry at your event.",
    link: "Zero gate friction",
  },
];

const STEPS = [
  { icon: CalendarCog, title: "Create Your Event", text: "Add the required event information.", note: "Venue, schedule & description" },
  { icon: Ticket, title: "Set Up Tickets", text: "Configure the tickets offered for your event.", note: "Tiers, pricing & capacities" },
  { icon: Rocket, title: "Publish Your Event", text: "Make your event available to attendees.", note: "Live discovery link instantly" },
  {
    icon: ListChecks,
    title: "Manage Your Event",
    text: "Track orders, manage attendees, and handle QR check-in.",
    note: "Real-time control at the door",
  },
];

function EventTile({ image, alt, tag, title, place, imageClass }: {
  image: string;
  alt: string;
  tag: string;
  title: string;
  place: string;
  imageClass: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#f1e4e7] bg-white shadow-[0px_6px_18px_-10px_rgba(66,24,36,0.25)]">
      <img src={image} alt={alt} className={`w-full object-cover ${imageClass}`} />
      <div className="px-4 pb-4 pt-3">
        <span className="inline-flex rounded-full bg-[#FFD9DC] px-2 py-0.5 text-[10px] font-medium leading-3 text-brand-deep">
          {tag}
        </span>
        <div className="mt-1.5 text-[15px] font-semibold leading-5 text-black">{title}</div>
        <div className="mt-1 flex items-center gap-1 text-xs text-neutral-500">
          <MapPin className="size-3 text-brand-accent" />
          {place}
        </div>
      </div>
    </div>
  );
}

export function OrganizerLanding() {
  return (
    <div className="relative w-full overflow-hidden bg-white font-['Roboto',sans-serif]">
      {/* Soft pink glows behind the hero (top right) and the capabilities heading (left) */}
      <div className="pointer-events-none absolute right-[-60px] top-[-80px] size-[460px] rounded-full bg-[#FFD9DC]/60 blur-[90px]" aria-hidden />
      <div className="pointer-events-none absolute left-[60px] top-[460px] size-[360px] rounded-full bg-[#FFE4E9]/70 blur-[90px]" aria-hidden />

      {/* Hero */}
      <section className={`${CONTAINER} relative grid items-center gap-10 pb-10 pt-8 sm:pt-12 lg:grid-cols-[1fr_596px] lg:gap-6 lg:pb-[34px] lg:pt-[50px]`}>
        <div className="flex flex-col items-start lg:pt-[43px]">
          <span className="inline-flex h-[27px] items-center gap-2 rounded-full bg-[#FFEBF1] px-3.5 text-xs font-medium text-brand-accent">
            <span className="size-1.5 rounded-full bg-brand-accent" />
            TixOZA Organizer Suite
          </span>
          <h1 className="mt-5 lg:mt-[37px] text-[30px] font-bold leading-[38px] text-black sm:text-[35px] sm:leading-[44px]">
            Bring Your Events
            <br />
            to Life with <span className="font-medium text-brand-accent">Tixoza</span>
          </h1>
          <p className="mt-4 max-w-[470px] text-base leading-[29px] text-[#6C6C6C] sm:text-[17px]">
            Create events, sell tickets, and manage your attendees — all in one place.
          </p>
          <div className="mt-7 flex w-full gap-3 sm:w-auto sm:gap-4">
            <a
              href={ORGANIZER_SIGNUP_HREF}
              className="inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-brand-accent px-7 text-base font-semibold text-white transition-colors hover:bg-[#b23546] sm:flex-none"
            >
              Start Hosting <ArrowRight className="size-4" />
            </a>
            <Link
              href="/organizer/pricing"
              className="inline-flex h-[52px] flex-1 items-center justify-center rounded-full bg-[#FFD9DC] px-6 text-base font-semibold text-black transition-colors hover:bg-[#ffc9ce] sm:flex-none"
            >
              Explore Pricing
            </Link>
          </div>
          <p className="mt-9 flex items-start gap-2 text-xs font-medium leading-4 text-[#6C6C6C]">
            <MapPin className="size-3.5 shrink-0 text-brand-accent" />
            Empowering curated live music, cultural festivals, comedy &amp; workshops across Ahmedabad
          </p>
        </div>

        {/* Collage: two staggered columns */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="flex flex-col gap-3 pt-[56px] sm:gap-4 sm:pt-[98px]">
            <EventTile
              image={CONCERT_IMAGE}
              alt="Crowd in front of a lit concert stage"
              tag="Live Concert"
              title="Symphony Under Stars"
              place="Sindhu Bhavan Road"
              imageClass="h-[140px] sm:h-[223px]"
            />
            <div className="flex items-center gap-3 rounded-2xl bg-[#FFEBF1] px-4 py-3 sm:h-[70px]">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-accent">
                <QrCode className="size-5 text-white" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-5 text-black sm:text-base">Instant Check-in</div>
                <div className="text-[11px] leading-4 text-neutral-500 sm:text-xs">Fast QR scans on mobile</div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex h-[118px] flex-col justify-between rounded-2xl bg-brand-accent p-4 text-white shadow-[0px_10px_24px_-12px_rgba(199,63,80,0.8)] sm:h-[143px]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] sm:text-xs">Host Experience</span>
                <Ticket className="size-4" />
              </div>
              <div>
                <div className="text-base font-semibold leading-6 sm:text-lg">100% Control</div>
                <div className="text-[11px] leading-4 text-white/85 sm:text-xs">Manage tiers, timing &amp; guests</div>
              </div>
            </div>
            <EventTile
              image={WORKSHOP_IMAGE}
              alt="Hands shaping clay on a pottery wheel"
              tag="Cultural Workshop"
              title="Design & Clay Studio"
              place="Vastrapur Lake Arts"
              imageClass="h-[160px] sm:h-[255px]"
            />
          </div>
        </div>
      </section>

      {/* Platform capabilities */}
      <section className={`${CONTAINER} relative pt-8 sm:pt-[27px]`}>
        <div className="text-center">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-brand-accent">Organizer Platform</span>
          <h2 className="mt-2.5 text-xl font-semibold leading-8 text-black sm:text-2xl">
            Platform Capabilities Built for Creators
          </h2>
          <p className="mt-1.5 text-sm leading-5 text-[#6C6C6C]">
            Everything you need to successfully execute and coordinate your experiences.
          </p>
        </div>
        <div className="mt-7 grid grid-cols-1 gap-4 sm:mt-[22px] sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {CAPABILITIES.map(({ icon: Icon, title, text, link }) => (
            <div key={title} className="flex flex-col rounded-2xl bg-[#FFF0F3] px-6 pb-6 pt-6 lg:h-[264px]">
              <span className="flex size-12 items-center justify-center rounded-xl bg-[#FFD9DC]">
                <Icon className="size-5 text-brand-accent" />
              </span>
              <h3 className="mt-6 text-lg font-semibold leading-[26px] text-black">{title}</h3>
              <p className="mt-2 text-sm leading-[23px] text-[#6C6C6C]">{text}</p>
              <span className="mt-auto flex items-center gap-0.5 pt-4 text-xs font-semibold text-brand-accent">
                {link} <ChevronRight className="size-3.5" />
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className={`${CONTAINER} relative pt-10`}>
        <span className="text-xs font-medium uppercase tracking-[0.06em] text-brand-accent">Lifecycle</span>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold leading-8 text-black sm:text-[23px]">How It Works</h2>
            <p className="mt-1.5 text-sm leading-5 text-[#6C6C6C]">
              A streamlined, sequential path from concept to door opening.
            </p>
          </div>
          <span className="flex items-center gap-2 text-xs font-semibold text-[#6C6C6C]">
            <span className="size-2.5 rounded-full bg-brand-accent" />4 simple steps to launch
          </span>
        </div>
        <ol className="mt-6 grid grid-cols-1 gap-4 sm:mt-[38px] sm:grid-cols-2 lg:grid-cols-4 lg:gap-[25px]">
          {STEPS.map(({ icon: Icon, title, text, note }, i) => (
            <li
              key={title}
              className="flex flex-col rounded-2xl border border-[#f1ecee] bg-white px-6 pb-6 pt-6 shadow-[0px_4px_14px_-8px_rgba(15,23,42,0.12)] lg:h-[227px]"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-full bg-brand-accent text-sm font-semibold text-white">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Icon className="size-5 text-brand-deep" />
              </div>
              <h3 className="mt-5 text-lg font-semibold leading-[26px] text-black">{title}</h3>
              <p className="mt-2 text-sm leading-[23px] text-[#6C6C6C]">{text}</p>
              <span className="mt-auto pt-4 text-[10px] font-medium text-neutral-600">{note}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing teaser */}
      <section className={`${CONTAINER} relative pb-12 pt-8 sm:pb-[50px]`}>
        <div className="flex flex-col items-start gap-6 rounded-[28px] bg-[#FFF1F1] px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-14 lg:h-[214px]">
          <div>
            <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-[#FFD9DC] px-2.5 text-xs font-medium text-brand-deep">
              <Tag className="size-3.5" />
              Transparent Model
            </span>
            <h2 className="mt-3 text-xl font-semibold leading-8 text-black sm:text-2xl">Simple, Transparent Pricing</h2>
            <p className="mt-2 text-sm leading-5 text-[#6C6C6C]">Explore the pricing options for hosting events on Tixoza.</p>
          </div>
          <Link
            href="/organizer/pricing"
            className="inline-flex h-[52px] shrink-0 items-center gap-2 rounded-full bg-brand-accent px-8 text-base font-semibold text-white transition-colors hover:bg-[#b23546]"
          >
            View Pricing <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

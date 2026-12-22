import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, HeartHandshake, MapPin, QrCode, ShieldCheck, Sparkles, Ticket, Users } from "lucide-react";
import { CONTAINER, CtaBand, IconCard, OUTLINE_BUTTON, PageHero, PageShell, PRIMARY_BUTTON, SectionHeading } from "@/components/content/kit";
import { getPlatformStats } from "@/lib/api/platform";

export const metadata: Metadata = {
  title: "About Us | TixOza",
  description: "TixOza helps people discover live events around them and helps organizers sell tickets with ease.",
};

const VALUES = [
  { icon: BadgeCheck, title: "Genuine tickets only", text: "Every ticket is issued by TixOza for a verified organizer, with its own QR gate pass. No resellers, no guesswork at the gate." },
  { icon: ShieldCheck, title: "Safe payments", text: "Payments run through a trusted gateway, and refunds follow the policy shown on each event before you book." },
  { icon: HeartHandshake, title: "Fair to organizers", text: "Simple, published fees, clear payouts and the tools to run entry on the day, from ticket types to gate scanners." },
  { icon: Sparkles, title: "Made for discovery", text: "Browse by mood, city, date or price, and save the events you love so you never miss the ones that matter." },
];

const JOURNEY = [
  { icon: MapPin, title: "Discover", text: "Find concerts, comedy, sports, workshops and festivals happening in your city." },
  { icon: Ticket, title: "Book", text: "Pick your tickets, add attendee details and pay securely in a few taps." },
  { icon: QrCode, title: "Enter", text: "Show the QR gate pass on your phone. Staff scan it and you're in." },
];

const format = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}K+` : n.toLocaleString("en-IN"));

export default async function AboutPage() {
  const stats = await getPlatformStats().catch(() => null);
  const figures = stats
    ? [
        { label: "Events listed", value: format(stats.total_events) },
        { label: "Organizers", value: format(stats.total_organizers) },
        { label: "Tickets sold", value: format(stats.total_tickets_sold) },
        { label: "Visits", value: format(stats.total_visits) },
      ]
    : null;

  return (
    <PageShell>
      <PageHero
        eyebrow="About TixOza"
        accent="Live experiences,"
        title="made easy to find and book"
        intro="TixOza is a ticketing platform for live events. We help people discover what's happening around them, and help organizers sell tickets, manage entry and get paid."
        actions={
          <>
            <Link href="/events" className={PRIMARY_BUTTON}>
              Explore Events
            </Link>
            <Link href="/organizer" className={OUTLINE_BUTTON}>
              Host an Event
            </Link>
          </>
        }
      />

      {figures && (
        <section className={`${CONTAINER} -mt-2 sm:-mt-4`} aria-label="TixOza in numbers">
          <dl className="grid grid-cols-2 gap-4 rounded-[24px] bg-surface p-6 shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] sm:p-8 lg:grid-cols-4">
            {figures.map((f) => (
              <div key={f.label} className="text-center lg:border-r lg:border-hex-eee6e8 lg:last:border-r-0">
                <dd className="text-[30px] font-bold leading-10 tracking-[-0.02em] text-brand-accent sm:text-[38px] sm:leading-[48px]">{f.value}</dd>
                <dt className="mt-1 text-[13px] text-body sm:text-sm">{f.label}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className={`${CONTAINER} pt-10 sm:pt-[72px]`}>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <SectionHeading title="Our story" align="left" />
            <div className="mt-4 space-y-4 text-[15px] leading-[26px] text-hex-55484c">
              <p>
                Great events often go unnoticed, and booking them can mean long queues, unclear prices and paper tickets that get lost. We started TixOza to change
                that: one place to find live experiences in your city, with honest prices and a ticket that lives on your phone.
              </p>
              <p>
                For organizers, we built the tools we wished existed: create an event in minutes, set ticket types and sale windows, track sales live, scan guests in
                at the gate and request payouts without chasing anyone.
              </p>
            </div>
          </div>
          <div className="rounded-[24px] bg-[linear-gradient(100deg,var(--color-hex-ffe3e7)_0%,var(--color-hex-fff0f0)_100%)] p-7 sm:p-9">
            {/* Title beside its icon */}
            <div className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface shadow-[0_2px_6px_-3px_rgba(199,63,80,0.3)]">
                <Users className="size-[22px] text-brand-accent" aria-hidden="true" />
              </span>
              <h3 className="text-[22px] font-semibold leading-8 text-hex-2a1218">Our mission</h3>
            </div>
            <p className="mt-4 text-[16px] leading-[27px] text-hex-55484c">
              To bring people together through live experiences, by making every event easy to discover, simple to book and smooth to attend.
            </p>
          </div>
        </div>
      </section>

      <section className={`${CONTAINER} pt-10 sm:pt-[72px]`}>
        <SectionHeading title="What we stand for" sub="The promises behind every ticket on TixOza." />
        <div className="mt-6 grid gap-3 sm:mt-10 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <IconCard key={v.title} {...v} />
          ))}
        </div>
      </section>

      <section className={`${CONTAINER} py-10 sm:py-[72px]`}>
        <SectionHeading title="How TixOza works" sub="From finding an event to walking through the gate." />
        <ol className="mt-6 grid gap-3 sm:mt-10 sm:gap-5 md:grid-cols-3">
          {JOURNEY.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-3.5 rounded-[20px] border border-hex-f4ecee bg-surface p-4 sm:gap-4 sm:p-6">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-white sm:size-12">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <span className="text-[11px] font-bold tracking-[0.16em] text-brand-accent">STEP {String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-1 text-[18px] font-semibold leading-6 text-hex-171513">{title}</h3>
                <p className="mt-1.5 text-[14px] leading-6 text-body">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <CtaBand
        title="Ready for your next experience?"
        text="Browse what's on near you, or bring your own event to people in your city."
        primary={{ href: "/events", label: "Explore Events" }}
        secondary={{ href: "/organizer", label: "For Organizers" }}
      />
    </PageShell>
  );
}

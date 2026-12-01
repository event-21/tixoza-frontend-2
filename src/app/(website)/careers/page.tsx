import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, Lightbulb, Rocket, Smile, Target, Users } from "lucide-react";
import { CONTAINER, CtaBand, IconCard, PageHero, PageShell, PRIMARY_BUTTON, SectionHeading } from "@/components/content/kit";

export const metadata: Metadata = {
  title: "Careers | TixOza",
  description: "Help us build the easiest way to discover, book and host live events.",
};

const CULTURE = [
  { icon: Target, title: "Own the outcome", text: "Small teams, clear goals and the freedom to decide how to get there. You ship things people use every weekend." },
  { icon: Users, title: "Build for real people", text: "Attendees at the gate and organizers on show day are why we exist. We talk to them, and it shows in what we build." },
  { icon: Lightbulb, title: "Keep it simple", text: "We prefer the plain solution that works over the clever one that doesn't. Fewer steps, fewer surprises." },
  { icon: Smile, title: "Enjoy the show", text: "We love live events, and we make time to go to them together. Good work and a good time are not opposites." },
];

const TEAMS = ["Engineering", "Product & Design", "Partnerships", "Customer Support", "Marketing", "Operations"];

export default function CareersPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Careers at TixOza"
        accent="Build the future"
        title="of live experiences"
        intro="We're a growing team making it easier for people to find great events and for organizers to run them. If that sounds like your kind of work, we'd love to hear from you."
        actions={
          <a href="#openings" className={PRIMARY_BUTTON}>
            See Openings
          </a>
        }
      />

      <section className={`${CONTAINER} pt-4 sm:pt-6`}>
        <SectionHeading title="How we work" sub="What you can expect from us, and what we value in each other." />
        <div className="mt-6 grid gap-3 sm:mt-10 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CULTURE.map((c) => (
            <IconCard key={c.title} {...c} />
          ))}
        </div>
      </section>

      <section className={`${CONTAINER} pt-10 sm:pt-[72px]`}>
        <SectionHeading title="Teams we hire for" sub="Roles open up across the company as we grow." />
        <ul className="mt-8 flex flex-wrap justify-center gap-3 sm:mt-10">
          {TEAMS.map((team) => (
            <li key={team} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#F4ECEE] bg-white px-5 text-[14px] font-medium text-[#2A1218]">
              <Briefcase className="size-4 text-brand-accent" aria-hidden="true" />
              {team}
            </li>
          ))}
        </ul>
      </section>

      <section id="openings" className={`${CONTAINER} scroll-mt-24 py-10 sm:py-[72px]`}>
        <SectionHeading title="Open positions" />
        <div className="mx-auto mt-8 flex max-w-[760px] flex-col items-center rounded-[24px] bg-white px-6 py-10 text-center shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] sm:mt-10 sm:px-12">
          <span className="grid size-14 place-items-center rounded-full bg-[#FFE7EA]">
            <Rocket className="size-6 text-brand-accent" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-[20px] font-semibold leading-7 text-[#171513]">No open roles right now</h3>
          <p className="mt-2 max-w-[520px] text-[15px] leading-6 text-[#6C6C6C]">
            We&apos;re not hiring for a specific role at the moment, but we always like meeting people who care about live events. Tell us about yourself and the
            work you&apos;d like to do, and we&apos;ll reach out when something fits.
          </p>
          <Link href="/help" className={`${PRIMARY_BUTTON} mt-6`}>
            Introduce Yourself
          </Link>
          <p className="mt-3 text-xs text-[#6C6C6C]">Use the Help Center form with the subject &ldquo;Careers&rdquo;.</p>
        </div>
      </section>

      <CtaBand
        title="Curious what we've built?"
        text="Explore the events on TixOza today, or see the tools we give organizers."
        primary={{ href: "/events", label: "Explore Events" }}
        secondary={{ href: "/about", label: "About Us" }}
      />
    </PageShell>
  );
}

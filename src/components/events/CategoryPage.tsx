// Footer category pages (/movies, /sports, /plays, /activities): a category header above the events list, pre-filtered.
import React from "react";
import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { EventsListing } from "./EventsListing";

export function CategoryPage({ icon: Icon, title, intro, category }: { icon: LucideIcon; title: string; intro: string; category: string[] }) {
  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-6 sm:pt-10 xl:pt-14 pb-10 xl:pb-[60px]">
        <section
          aria-labelledby="category-title"
          className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(110deg,#431824_0%,#8C173A_60%,var(--color-brand-accent)_100%)] px-6 py-8 text-white sm:px-10 sm:py-11"
        >
          <span className="absolute -right-10 -top-10 size-48 rounded-full bg-white/10" aria-hidden="true" />
          <span className="absolute right-24 -bottom-16 size-36 rounded-full bg-white/5" aria-hidden="true" />
          <Link href="/events" className="relative -my-3 inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-white/80 hover:text-white">
            <ArrowLeft className="size-4" aria-hidden="true" />
            All Events
          </Link>
          <div className="relative mt-4 flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <h1 id="category-title" className="text-[30px] font-bold leading-9 tracking-[-0.02em] sm:text-[40px] sm:leading-[48px]">
              {title}
            </h1>
          </div>
          <p className="relative mt-3 max-w-[620px] text-[15px] leading-6 text-white/85 sm:text-base">{intro}</p>
        </section>

        <div className="mt-8 sm:mt-10">
          <EventsListing category={category} />
        </div>
      </div>
    </div>
  );
}

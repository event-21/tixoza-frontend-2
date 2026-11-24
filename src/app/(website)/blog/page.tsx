import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Lightbulb, Megaphone, Ticket } from "lucide-react";
import { CONTAINER, CtaBand, PageHero, PageShell } from "@/components/content/kit";
import { BLOG_POSTS, formatPostDate, type BlogPost } from "@/data/blog";

export const metadata: Metadata = {
  title: "Blog | TixOza",
  description: "Guides and tips for booking, attending and hosting live events on TixOza.",
};

const COVER_ICON = { Guides: Ticket, Tips: Lightbulb, "For Organizers": Megaphone } as const;

function Cover({ post, large }: { post: BlogPost; large?: boolean }) {
  const Icon = COVER_ICON[post.category];
  return (
    <div
      className={`relative flex items-end overflow-hidden rounded-[18px] p-5 ${large ? "aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[300px]" : "aspect-[16/9]"}`}
      style={{ background: `linear-gradient(135deg, ${post.cover[0]} 0%, ${post.cover[1]} 100%)` }}
      aria-hidden="true"
    >
      <span className="absolute -right-6 -top-6 size-32 rounded-full bg-white/10" />
      <span className="absolute -right-2 top-14 size-16 rounded-full bg-white/10" />
      <span className="absolute left-1/2 top-1/2 grid size-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-white/15 sm:size-20">
        <Icon className="size-9 text-white" strokeWidth={1.6} />
      </span>
      <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">{post.category}</span>
    </div>
  );
}

function Meta({ post }: { post: BlogPost }) {
  return (
    <p className="flex items-center gap-2 text-xs text-[#6C6C6C]">
      <time dateTime={post.date}>{formatPostDate(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3.5" aria-hidden="true" />
        {post.readMinutes} min read
      </span>
    </p>
  );
}

export default function BlogPage() {
  const [featured, ...rest] = BLOG_POSTS;
  return (
    <PageShell>
      <PageHero eyebrow="TixOza Blog" accent="Stories & guides" title="for event lovers" intro="How to book, what to expect at the gate, and tips for hosting events people remember." />

      <section className={`${CONTAINER} pb-14 sm:pb-[72px]`}>
        <Link
          href={`/blog/${featured.slug}`}
          className="group grid gap-6 rounded-[24px] bg-white p-4 shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] transition hover:shadow-[0_22px_50px_-20px_rgba(66,24,36,0.3)] sm:p-5 lg:grid-cols-[1.15fr_1fr] lg:gap-10"
        >
          <Cover post={featured} large />
          <div className="flex flex-col justify-center px-1 pb-2 lg:py-6 lg:pr-6">
            <span className="text-[11px] font-bold tracking-[0.16em] text-brand-accent">FEATURED</span>
            <h2 className="mt-2 text-[24px] font-bold leading-8 text-[#171513] group-hover:text-brand-accent sm:text-[30px] sm:leading-[38px]">{featured.title}</h2>
            <p className="mt-3 text-[15px] leading-6 text-[#6C6C6C]">{featured.excerpt}</p>
            <div className="mt-4">
              <Meta post={featured} />
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent">
              Read guide <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </div>
        </Link>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group flex flex-col rounded-[20px] border border-[#F4ECEE] bg-white p-4 transition hover:border-[#F3C9D2] hover:shadow-[0_14px_34px_-20px_rgba(66,24,36,0.3)]"
            >
              <Cover post={post} />
              <div className="flex flex-1 flex-col px-1 pb-1 pt-4">
                <h3 className="text-[18px] font-semibold leading-6 text-[#171513] group-hover:text-brand-accent">{post.title}</h3>
                <p className="mt-2 flex-1 text-[14px] leading-6 text-[#6C6C6C]">{post.excerpt}</p>
                <div className="mt-4">
                  <Meta post={post} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <CtaBand title="Find your next night out" text="Concerts, comedy, sports and more, happening near you." primary={{ href: "/events", label: "Explore Events" }} />
    </PageShell>
  );
}

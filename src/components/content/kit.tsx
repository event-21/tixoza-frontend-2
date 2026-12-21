// Building blocks for the footer's content pages (About, Careers, Blog, Press, legal, categories).
// Same look as the For Organizers landing: blush hero band, crimson accents, rounded white cards.
import React from "react";
import Link from "next/link";
import { Sparkle, type LucideIcon } from "lucide-react";

export const CONTAINER = "w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px]";
export const SECTION_TITLE = "text-[26px] font-bold leading-8 tracking-[-0.01em] text-hex-171513 sm:text-[34px] sm:leading-[44px]";
export const SECTION_SUB = "mt-2.5 text-[15px] leading-6 text-body";
export const PRIMARY_BUTTON =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] px-7 text-[15px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(199,63,80,0.7)] transition hover:opacity-95";
export const OUTLINE_BUTTON =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-brand-accent bg-surface px-7 text-[15px] font-semibold text-brand-accent transition hover:bg-hex-fff5f7";

export function PageShell({ children }: { children: React.ReactNode }) {
  return <div className="w-full bg-hex-fefcfb font-['Roboto',sans-serif]">{children}</div>;
}

/** Blush gradient band with an eyebrow pill, the page title and an intro line. */
export function PageHero({
  eyebrow,
  title,
  accent,
  intro,
  actions,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  /** Part of the title shown in crimson, placed before `title` */
  accent?: string;
  intro: React.ReactNode;
  actions?: React.ReactNode;
  align?: "center" | "left";
}) {
  const centered = align === "center";
  return (
    <section className="bg-[linear-gradient(180deg,var(--color-hex-fef2f2)_0%,var(--color-hex-fff6f6)_55%,var(--color-hex-fefcfb)_100%)] pb-8 pt-7 sm:pb-[60px] sm:pt-[64px]">
      <div className={`${CONTAINER} flex flex-col ${centered ? "items-center text-center" : "items-start"}`}>
        <span className="inline-flex h-8 items-center gap-2 rounded-full border border-hex-fbe3ea bg-surface px-4 text-[13px] font-medium text-hex-8c1d3a shadow-[0_2px_8px_-4px_rgba(199,63,80,0.25)]">
          <Sparkle className="size-3.5 fill-brand-accent text-brand-accent" aria-hidden="true" />
          {eyebrow}
        </span>
        {/* The crimson part gets its own line, so the heading always reads as two balanced lines. */}
        <h1 className="mt-4 max-w-[860px] text-balance text-[30px] font-extrabold leading-[38px] tracking-[-0.025em] text-hex-171513 sm:mt-5 sm:text-[48px] sm:leading-[58px]">
          {accent && (
            <span className="block bg-[linear-gradient(97deg,#8C1D3A_0%,var(--color-brand-accent)_100%)] bg-clip-text pb-0.5 text-transparent dark:bg-none dark:text-white">{accent}</span>
          )}
          {title}
        </h1>
        <p
          className={`mt-4 max-w-[600px] text-pretty text-[15px] leading-[25px] text-hex-5c4f53 sm:mt-5 sm:text-[17px] sm:leading-[28px] ${centered ? "px-1" : ""}`}
        >
          {intro}
        </p>
        {/* Phones: the buttons share the row equally; from sm they size to their labels. */}
        {actions && (
          <div
            className={`mt-6 flex w-full max-w-[420px] gap-3 sm:mt-8 sm:w-auto sm:max-w-none sm:flex-wrap [&>*]:flex-1 [&>*]:px-4 sm:[&>*]:flex-none sm:[&>*]:px-7 ${centered ? "justify-center" : ""}`}
          >
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}

export function SectionHeading({ title, sub, align = "center" }: { title: string; sub?: string; align?: "center" | "left" }) {
  return (
    <div className={align === "center" ? "text-center" : undefined}>
      <h2 className={SECTION_TITLE}>{title}</h2>
      {sub && <p className={SECTION_SUB}>{sub}</p>}
    </div>
  );
}

export function IconCard({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    // Phones: icon beside the text in a shorter card; sm+: icon above, as designed.
    <div className="flex gap-3.5 rounded-[20px] border border-hex-f4ecee bg-surface p-4 sm:block sm:p-7">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-hex-ffe7ea sm:size-12">
        <Icon className="size-5 text-brand-accent sm:size-[22px]" aria-hidden="true" />
      </span>
      <div className="min-w-0">
      <h3 className="text-[17px] font-semibold leading-6 text-hex-171513 sm:mt-5 sm:text-[19px] sm:leading-7">{title}</h3>
      <p className="mt-1 text-sm leading-[22px] text-body sm:mt-2.5 sm:text-[14.5px] sm:leading-6">{text}</p>
      </div>
    </div>
  );
}

/** Wine-coloured closing band with one or two buttons. */
export function CtaBand({ title, text, primary, secondary }: { title: string; text: string; primary: { href: string; label: string }; secondary?: { href: string; label: string } }) {
  return (
    <section className={`${CONTAINER} pb-10 sm:pb-[72px]`}>
      <div className="flex flex-col items-start gap-5 rounded-[24px] bg-[linear-gradient(110deg,#431824_0%,#8C173A_100%)] p-6 text-white sm:gap-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:px-14">
        <div className="max-w-[640px]">
          <h2 className="text-[24px] font-bold leading-8 sm:text-[30px] sm:leading-[38px]">{title}</h2>
          <p className="mt-2 text-[15px] leading-6 text-white/85">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={primary.href} className="inline-flex h-12 items-center justify-center rounded-full bg-surface px-7 text-[15px] font-semibold text-brand-deep transition hover:bg-hex-fff0f3">
            {primary.label}
          </Link>
          {secondary && (
            <Link href={secondary.href} className="inline-flex h-12 items-center justify-center rounded-full border border-surface/60 px-7 text-[15px] font-semibold text-white transition hover:bg-white/10">
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

// Long-form legal page: hero, a sticky "On this page" list on desktop and numbered sections.
import React from "react";
import Link from "next/link";
import { CONTAINER, PageHero, PageShell } from "./kit";

export interface LegalSection {
  id: string;
  title: string;
  /** Paragraphs; an array inside becomes a bullet list */
  body: (string | string[])[];
}

export function LegalDocument({ eyebrow, title, intro, updated, sections }: { eyebrow: string; title: string; intro: string; updated: string; sections: LegalSection[] }) {
  return (
    <PageShell>
      <PageHero eyebrow={eyebrow} title={title} intro={intro} />
      <div className={`${CONTAINER} pb-14 sm:pb-[72px]`}>
        <div className="grid items-start gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
          <nav aria-label="On this page" className="rounded-[20px] border border-hex-f4ecee bg-surface p-5 lg:sticky lg:top-[84px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-accent">On this page</p>
            <ol className="mt-3 space-y-1.5 text-[14px]">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="flex gap-2 rounded-md py-0.5 text-hex-55484c hover:text-brand-accent">
                    <span className="w-5 shrink-0 text-hex-b6a9ad">{i + 1}.</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="rounded-[24px] bg-surface p-6 shadow-[0_18px_44px_-24px_rgba(66,24,36,0.2)] sm:p-10">
            <p className="text-[13px] text-body">
              Last updated: <time dateTime={updated}>{new Date(`${updated}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</time>
            </p>
            <div className="mt-6 space-y-9">
              {sections.map((s, i) => (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24">
                  <h2 id={`${s.id}-title`} className="text-[19px] font-bold leading-7 text-hex-171513 sm:text-[21px]">
                    <span className="text-brand-accent">{i + 1}.</span> {s.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-[15px] leading-[26px] text-hex-3f3437">
                    {s.body.map((block, j) =>
                      Array.isArray(block) ? (
                        <ul key={j} className="space-y-2 pl-1">
                          {block.map((item) => (
                            <li key={item} className="flex gap-3">
                              <span className="mt-[10px] size-1.5 shrink-0 rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p key={j}>{block}</p>
                      ),
                    )}
                  </div>
                </section>
              ))}
            </div>
            <div className="mt-10 rounded-2xl bg-hex-fff5f7 p-5 text-[14px] leading-6 text-hex-55484c">
              Questions about this page? Reach us through the{" "}
              <Link href="/help" className="font-semibold text-brand-accent hover:underline">
                Help Center
              </Link>
              .
            </div>
          </article>
        </div>
      </div>
    </PageShell>
  );
}

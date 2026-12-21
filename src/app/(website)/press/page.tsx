import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Download, Mail, Newspaper } from "lucide-react";
import { CONTAINER, PageHero, PageShell, PRIMARY_BUTTON, SectionHeading } from "@/components/content/kit";
import { getPlatformStats } from "@/lib/api/platform";

export const metadata: Metadata = {
  title: "Press | TixOza",
  description: "Company facts, brand assets and media contact for TixOza.",
};

const COLOURS = [
  { name: "Crimson", hex: "#C73F50" },
  { name: "Wine", hex: "#421824" },
  { name: "Blush", hex: "#FFEAF0" },
];

export default async function PressPage() {
  const stats = await getPlatformStats().catch(() => null);
  const facts = [
    { label: "What we do", value: "Ticketing for live events" },
    { label: "Who it's for", value: "Event-goers and organizers" },
    ...(stats
      ? [
          { label: "Events listed", value: stats.total_events.toLocaleString("en-IN") },
          { label: "Organizers", value: stats.total_organizers.toLocaleString("en-IN") },
        ]
      : []),
  ];

  return (
    <PageShell>
      <PageHero
        eyebrow="Press & Media"
        accent="TixOza"
        title="in the news"
        intro="Writing about live events or ticketing? Here you'll find a short description of TixOza, our brand assets and how to reach us."
        actions={
          <Link href="/help" className={PRIMARY_BUTTON}>
            <Mail className="size-4" aria-hidden="true" />
            Contact for Press
          </Link>
        }
      />

      <section className={`${CONTAINER} pt-4 sm:pt-6`}>
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="rounded-[24px] border border-hex-f4ecee bg-surface p-6 sm:p-8">
            <span className="grid size-12 place-items-center rounded-xl bg-hex-ffe7ea">
              <Newspaper className="size-[22px] text-brand-accent" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-[22px] font-bold leading-8 text-hex-171513">About TixOza</h2>
            <div className="mt-3 space-y-3 text-[15px] leading-[26px] text-hex-55484c">
              <p>
                TixOza is a ticketing platform for live events. People use it to discover concerts, comedy, sports, workshops and festivals in their city, book
                tickets in a few taps and enter with a QR gate pass on their phone.
              </p>
              <p>
                Organizers use TixOza to create events, sell tickets with flexible ticket types and sale windows, track sales in real time, scan guests in at the gate
                and receive payouts.
              </p>
            </div>
          </div>
          <dl className="grid content-start gap-3 rounded-[24px] bg-[linear-gradient(100deg,var(--color-hex-ffe3e7)_0%,var(--color-hex-fff0f0)_100%)] p-6 sm:p-8">
            <h2 className="text-[18px] font-bold text-hex-2a1218">Fact sheet</h2>
            {facts.map((f) => (
              <div key={f.label} className="flex items-baseline justify-between gap-4 border-b border-hex-f3d6dc pb-3 last:border-0 last:pb-0">
                <dt className="text-[14px] text-body">{f.label}</dt>
                <dd className="text-right text-[15px] font-semibold text-hex-2a1218">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${CONTAINER} py-10 sm:py-[72px]`}>
        <SectionHeading title="Brand assets" sub="Please use the logo as provided, without stretching or recolouring it." />
        <div className="mt-6 grid gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-2">
          <div className="flex flex-col rounded-[20px] border border-hex-f4ecee bg-surface p-6">
            <div className="grid h-[160px] place-items-center rounded-2xl bg-hex-fff5f7">
              <Image src="/logo.svg" alt="TixOza logo" width={200} height={51} className="h-[51px] w-auto dark:hidden" />
              <Image src="/logo-dark.svg" alt="TixOza logo" width={200} height={51} className="h-[51px] w-auto hidden dark:inline" />
            </div>
            <div className="mt-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-[17px] font-semibold text-hex-171513">Logo</h3>
                <p className="text-[13px] text-body">SVG, for light backgrounds</p>
              </div>
              <a
                href="/logo.svg"
                download="tixoza-logo.svg"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent transition hover:bg-hex-fff5f7"
              >
                <Download className="size-4" aria-hidden="true" />
                Download
              </a>
            </div>
          </div>
          <div className="rounded-[20px] border border-hex-f4ecee bg-surface p-6">
            <h3 className="text-[17px] font-semibold text-hex-171513">Brand colours</h3>
            <p className="text-[13px] text-body">Font: Roboto</p>
            <ul className="mt-5 grid grid-cols-3 gap-3">
              {COLOURS.map((c) => (
                <li key={c.hex}>
                  <span className="block h-[92px] rounded-2xl border border-foreground/5" style={{ background: c.hex }} aria-hidden="true" />
                  <p className="mt-2 text-[14px] font-semibold text-hex-171513">{c.name}</p>
                  <p className="text-[12px] uppercase text-body">{c.hex}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start gap-4 rounded-[24px] bg-surface p-6 shadow-[0_18px_44px_-20px_rgba(66,24,36,0.22)] sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="text-[20px] font-bold leading-7 text-hex-171513">Media enquiries</h2>
            <p className="mt-1 text-[15px] leading-6 text-body">Send us your question through the Help Center with the subject &ldquo;Press&rdquo;, and we&apos;ll get back to you.</p>
          </div>
          <Link href="/help" className={`${PRIMARY_BUTTON} shrink-0`}>
            Contact Us
          </Link>
        </div>
      </section>
    </PageShell>
  );
}

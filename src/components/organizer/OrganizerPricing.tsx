import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Tag } from "lucide-react";
import type { PlatformFeeTier } from "@/lib/api/platform";
import { FeeCalculator } from "./FeeCalculator";
import { ORGANIZER_SIGNUP_HREF } from "./OrganizerLanding";

const CONTAINER = "w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px]";

const INCLUDED = [
  "Zero setup or listing fees",
  "Unlimited ticket tiers & promo codes",
  "Mobile-optimised event page",
  "QR gate passes & check-in",
  "Refund and cancellation tools",
];

const priceBand = (t: PlatformFeeTier) =>
  t.max_amount === null
    ? `Above ₹${(t.min_amount - 1).toLocaleString("en-IN")}`
    : t.min_amount === 0
      ? `Up to ₹${t.max_amount.toLocaleString("en-IN")}`
      : `₹${t.min_amount.toLocaleString("en-IN")} – ₹${t.max_amount.toLocaleString("en-IN")}`;

export function OrganizerPricing({ tiers }: { tiers: PlatformFeeTier[] }) {
  const lowestRate = tiers.length ? Math.min(...tiers.map((t) => Number(t.percentage))) : null;

  return (
    <div className={`${CONTAINER} py-8 font-['Roboto',sans-serif] sm:py-12`}>
      <Link href="/organizer" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6C6C6C] hover:text-brand-accent">
        <ArrowLeft className="size-4" /> For Organizers
      </Link>

      <div className="mt-5">
        <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-[#FFD9DC] px-2.5 text-xs font-medium text-brand-deep">
          <Tag className="size-3.5" />
          Transparent Model
        </span>
        <h1 className="mt-3 text-[28px] font-bold leading-9 text-black sm:text-[35px] sm:leading-[44px]">
          Simple, Transparent Pricing
        </h1>
        <p className="mt-2 max-w-[560px] text-base leading-7 text-[#6C6C6C]">
          No setup cost. You only pay a small fee when a ticket sells — free events stay free.
        </p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <div className="rounded-[28px] bg-[#FFF1F1] p-6 sm:p-8">
          <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="text-sm text-[#6C6C6C]">Starting at</span>
            <span className="text-5xl font-bold leading-none text-brand-accent">{lowestRate ?? 0}%</span>
            <span className="text-sm text-[#6C6C6C]">per ticket sold</span>
          </div>

          {tiers.length > 0 ? (
            <div className="mt-6 overflow-hidden rounded-2xl bg-white">
              <div className="grid grid-cols-2 bg-[#FFD9DC] px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-brand-deep">
                <span>Ticket price</span>
                <span className="text-right">Platform fee</span>
              </div>
              {tiers.map((t) => (
                <div key={t.id} className="grid grid-cols-2 border-t border-[#f6dde2] px-4 py-3 text-sm">
                  <span className="text-slate-700">{priceBand(t)}</span>
                  <span className="text-right font-semibold text-black">{Number(t.percentage)}%</span>
                </div>
              ))}
              <div className="grid grid-cols-2 border-t border-[#f6dde2] px-4 py-3 text-sm">
                <span className="text-slate-700">Free tickets</span>
                <span className="text-right font-semibold text-emerald-600">₹0</span>
              </div>
            </div>
          ) : (
            <p className="mt-6 rounded-2xl bg-white px-4 py-3 text-sm text-[#6C6C6C]">
              Fee details are unavailable right now. Please try again in a moment.
            </p>
          )}

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {INCLUDED.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#FFD9DC]">
                  <Check className="size-3 stroke-[3] text-brand-accent" />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <a
            href={ORGANIZER_SIGNUP_HREF}
            className="mt-7 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-brand-accent px-8 text-base font-semibold text-white transition-colors hover:bg-[#b23546] sm:w-auto"
          >
            Start Hosting <ArrowRight className="size-4" />
          </a>
        </div>

        {tiers.length > 0 && <FeeCalculator tiers={tiers} />}
      </div>
    </div>
  );
}

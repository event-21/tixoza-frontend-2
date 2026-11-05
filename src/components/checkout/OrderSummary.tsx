"use client";

import React from "react";
import Link from "next/link";
import { CalendarDays, Headset, Info, Loader2, MapPin, ShieldCheck, Tag } from "lucide-react";
import { BACKEND_PENDING } from "@/components/portal/ui/DataState";
import { Input } from "@/components/ui/input";
import { categoryMeta, formatPrice, type EventCategory } from "@/data/events";
import { formatTime, type EventDetail } from "@/data/eventDetails";
import { CATEGORY_KIND, type OrderLine } from "@/data/checkout";
import type { PriceBreakdown } from "@/lib/pricing";

/** "Sat, 24 Oct 2026" */
const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(iso))
    .replace(/^(\w+) /, "$1, ");

interface OrderSummaryProps {
  event: EventDetail;
  lines: OrderLine[];
  ticketCount: number;
  price: PriceBreakdown;
  onPay: () => void;
  paying: boolean;
}

export function OrderSummary({ event, lines, ticketCount, price, onPay, paying }: OrderSummaryProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:px-[25px] sm:pt-6 sm:pb-[25px]">
      {/* Event */}
      <div className="flex gap-4">
        <img src={event.image} alt="" className="size-20 shrink-0 rounded-md object-cover" />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5">
            <span className="rounded-full bg-rose-100 px-2 py-px text-[10px] font-medium text-brand-accent">
              {CATEGORY_KIND[event.category as EventCategory] ?? categoryMeta(event.category).label}
            </span>
            <span className="text-[10px] text-slate-500">{event.heroTags.live}</span>
          </p>
          <h2 className="mt-1 text-base font-semibold leading-6 text-slate-900 line-clamp-2">{event.title}</h2>
          <p className="mt-[5px] flex items-center gap-1.5 text-xs leading-4 text-slate-500">
            <CalendarDays className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
            {shortDay(event.startsAt)} • {formatTime(event.startsAt)}
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs leading-4 text-slate-500">
            <MapPin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
            <span className="truncate">{[event.venue.name, event.city].filter(Boolean).join(", ")}</span>
          </p>
        </div>
      </div>

      {/* Items */}
      <div className="mt-2 border-t border-slate-100 pt-3">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-900">Order Items</h3>
        <ul className="mt-3 space-y-3">
          {lines.map((l) => (
            <li key={l.tier.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900">
                  {l.qty}x {l.tier.name}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {formatPrice(l.tier.price)} per ticket • {l.tier.area}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-900">{formatPrice(l.tier.price * l.qty)}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Promo: the backend accepts a code but doesn't apply it yet, so nothing here can change the price. */}
      <div className="mt-[17px]" title={BACKEND_PENDING}>
        <label htmlFor="promo" className="block text-xs leading-4 font-semibold text-slate-900">
          Have a Promo or Referral Code?
        </label>
        <div className="mt-2 flex gap-2">
          <div className="relative flex-1">
            <Input
              id="promo"
              disabled
              placeholder="Promo codes are coming soon"
              autoComplete="off"
              className="h-9 rounded-md border-slate-200 pr-9 text-[13px] sm:text-xs text-slate-900 shadow-none"
            />
            <Tag className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand-accent" aria-hidden="true" />
          </div>
          <button
            type="button"
            disabled
            className="h-9 min-w-[75px] rounded-md bg-[linear-gradient(97deg,#421824_0%,#9e2f40_100%)] px-4 text-xs font-semibold text-white opacity-50 cursor-not-allowed"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Breakdown */}
      <dl className="mt-3 space-y-[10px] text-xs">
        <div className="flex justify-between">
          <dt className="text-slate-500">Subtotal ({ticketCount} tickets)</dt>
          <dd className="text-slate-500">{formatPrice(price.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="flex items-center gap-1 text-slate-500">
            Platform Convenience Fee
            <span title={`${formatPrice(event.convenienceFee ?? 0)} per paid ticket`}>
              <Info className="size-3.5" aria-label={`${formatPrice(event.convenienceFee ?? 0)} per paid ticket`} />
            </span>
          </dt>
          <dd className="text-slate-500">{formatPrice(price.platformFee)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex items-start justify-between">
        <div>
          <p className="text-lg font-semibold leading-6 text-slate-900">Total Amount</p>
          <p className="text-[10px] text-slate-500">Confirmed when your tickets are reserved</p>
        </div>
        <p className="text-lg font-bold leading-6 text-brand-accent">{formatPrice(price.total)}</p>
      </div>

      <button
        type="button"
        onClick={onPay}
        disabled={paying}
        className="mt-5 hidden lg:flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(97deg,#5a1a2b_0%,#C73F50_100%)] text-base font-semibold text-white shadow-[0_8px_20px_-8px_rgba(90,26,43,0.6)] transition hover:opacity-95 active:scale-[0.99] disabled:opacity-80 cursor-pointer"
      >
        {paying && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {paying ? "Securing your seats…" : "Payment"}
      </button>
      <p className="mt-2 hidden lg:block text-center text-[10px] text-slate-500">256-Bit SSL Encrypted • UPI, Cards, NetBanking</p>

      <div className="mt-2 border-t border-slate-100 pt-4">
        <p className="flex items-center gap-2 text-[10px] text-brand-accent">
          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
          100% Genuine Buyer Guarantee — Authorized Box Office
        </p>
        <Link
          href="/help"
          className="mt-2 flex h-8 items-center justify-between rounded-md bg-rose-50 px-2.5 text-[10px] text-slate-600 transition hover:bg-rose-100"
        >
          <span className="flex items-center gap-2">
            <Headset className="size-3.5 text-brand-accent" aria-hidden="true" />
            Need help with this booking?
          </span>
          <span className="font-semibold text-brand-accent">Help Center</span>
        </Link>
      </div>
    </div>
  );
}

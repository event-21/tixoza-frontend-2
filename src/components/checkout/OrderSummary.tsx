"use client";

import React, { useState } from "react";
import { CalendarDays, CheckCircle2, Headset, Info, Loader2, MapPin, ShieldCheck, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { categoryMeta, formatPrice, type EventCategory } from "@/data/events";
import { formatTime, type EventDetail } from "@/data/eventDetails";
import { CATEGORY_KIND, type OrderLine } from "@/data/checkout";
import { findPromo, type PriceBreakdown, type PromoCode } from "@/lib/pricing";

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
  promo: PromoCode | null;
  onPromoChange: (promo: PromoCode | null) => void;
  onPay: () => void;
  paying: boolean;
}

export function OrderSummary({ event, lines, ticketCount, price, promo, onPromoChange, onPay, paying }: OrderSummaryProps) {
  const [code, setCode] = useState(promo?.code ?? "");
  const [promoError, setPromoError] = useState<string | null>(null);

  const applyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return setPromoError("Enter a promo or referral code");
    const found = findPromo(code);
    if (!found) return setPromoError("This code is invalid or has expired");
    setPromoError(null);
    setCode(found.code);
    onPromoChange(found);
  };

  const removePromo = () => {
    onPromoChange(null);
    setCode("");
  };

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
            <span className="truncate">{event.venue.name}, Ahmedabad</span>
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

      {/* Promo */}
      <form onSubmit={applyPromo} className="mt-[17px]" noValidate>
        <label htmlFor="promo" className="block text-xs leading-4 font-semibold text-slate-900">
          Have a Promo or Referral Code?
        </label>
        <div className="mt-2 flex gap-2">
          <div className="relative flex-1">
            <Input
              id="promo"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setPromoError(null);
              }}
              disabled={Boolean(promo)}
              placeholder="Enter code"
              autoComplete="off"
              aria-invalid={Boolean(promoError) || undefined}
              aria-describedby={promoError ? "promo-error" : undefined}
              className={`h-9 rounded-md pr-9 text-[13px] sm:text-xs uppercase text-slate-900 shadow-none disabled:opacity-100 disabled:bg-white focus-visible:ring-2 ${
                promoError ? "border-red-400 focus-visible:ring-red-200" : "border-slate-200 focus-visible:border-brand-accent focus-visible:ring-brand-accent/15"
              }`}
            />
            <Tag className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand-accent" aria-hidden="true" />
          </div>
          <button
            type="submit"
            disabled={Boolean(promo)}
            className="h-9 min-w-[75px] rounded-md bg-[linear-gradient(97deg,#421824_0%,#9e2f40_100%)] px-4 text-xs font-semibold text-white transition hover:opacity-95 disabled:cursor-default cursor-pointer"
          >
            {promo ? "Applied" : "Apply"}
          </button>
        </div>
        {promoError && (
          <p id="promo-error" className="mt-1.5 text-[11px] text-red-600">
            {promoError}
          </p>
        )}
        {promo && (
          <div className="mt-2 flex h-6 items-center justify-between rounded bg-rose-100/80 px-2.5 text-[10px] text-brand-accent" role="status">
            <span className="flex items-center gap-1.5 truncate">
              <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
              Code {promo.code} applied (-{formatPrice(price.discount)} {promo.label})
            </span>
            <button type="button" onClick={removePromo} className="shrink-0 font-medium hover:underline cursor-pointer">
              Remove
            </button>
          </div>
        )}
      </form>

      {/* Breakdown */}
      <dl className="mt-3 space-y-[10px] text-xs">
        <div className="flex justify-between">
          <dt className="text-slate-500">Subtotal ({ticketCount} tickets)</dt>
          <dd className="text-slate-500">{formatPrice(price.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="flex items-center gap-1 text-slate-500">
            Platform Convenience Fee
            <span title="₹60 per ticket for secure booking, instant QR delivery and support">
              <Info className="size-3.5" aria-label="₹60 per ticket" />
            </span>
          </dt>
          <dd className="text-slate-500">{formatPrice(price.platformFee)}</dd>
        </div>
        {price.taxes > 0 && (
          <div className="flex justify-between">
            <dt className="text-slate-500">Taxes (18% GST itemized)</dt>
            <dd className="text-slate-500">{formatPrice(price.taxes)}</dd>
          </div>
        )}
        {price.discount > 0 && (
          <div className="flex justify-between text-brand-accent">
            <dt>Promotional Discount</dt>
            <dd>-{formatPrice(price.discount)}</dd>
          </div>
        )}
      </dl>

      <div className="mt-3 flex items-start justify-between">
        <div>
          <p className="text-lg font-semibold leading-6 text-slate-900">Total Amount</p>
          <p className="text-[10px] text-slate-500">All taxes and fees included</p>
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
        <a
          href="tel:+917940008900"
          className="mt-2 flex h-8 items-center justify-between rounded-md bg-rose-50 px-2.5 text-[10px] text-slate-600 transition hover:bg-rose-100"
        >
          <span className="flex items-center gap-2">
            <Headset className="size-3.5 text-brand-accent" aria-hidden="true" />
            Ahmedabad Priority Desk
          </span>
          <span className="font-semibold text-brand-accent">+91 79 4000 8900</span>
        </a>
      </div>
    </div>
  );
}

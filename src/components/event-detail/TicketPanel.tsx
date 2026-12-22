"use client";

import React from "react";
import Link from "next/link";
import { Minus, Plus, Shield } from "lucide-react";
import { formatPrice } from "@/data/events";
import { formatDay, formatTime, type EventDetail, type TicketTier } from "@/data/eventDetails";
import { priceOrder } from "@/lib/pricing";

export const MAX_TICKETS = 10;

interface TicketPanelProps {
  event: EventDetail;
  tierId: string;
  quantity: number;
  onTierChange: (id: string) => void;
  onQuantityChange: (qty: number) => void;
}

const maxFor = (t: TicketTier) => Math.max(1, Math.min(MAX_TICKETS, t.maxPerOrder ?? MAX_TICKETS, t.remaining ?? MAX_TICKETS));

export function TicketPanel({ event, tierId, quantity, onTierChange, onQuantityChange }: TicketPanelProps) {
  const tier = event.tiers.find((t) => t.id === tierId) ?? event.tiers[0];
  if (!tier) {
    return (
      <div className="py-6 text-center">
        <p className="text-sm font-semibold text-slate-900">{event.isPast ? "This event has ended" : "Tickets coming soon"}</p>
        <p className="mt-1 text-xs text-slate-500">No ticket types are on sale for this event yet.</p>
      </div>
    );
  }

  const maxQty = maxFor(tier);
  const { subtotal, platformFee, total } = priceOrder(tier.price * quantity, tier.price > 0 ? quantity : 0, event);
  // Sold-out or closed tiers don't count towards "Tickets from".
  const buyable = event.tiers.filter((t) => !t.unavailableReason);
  const lowestPrice = Math.min(...(buyable.length ? buyable : event.tiers).map((t) => t.price));
  const checkoutHref = `/checkout?event=${encodeURIComponent(event.id)}&tier=${tier.id}&qty=${quantity}`;
  const blocked = tier.unavailableReason;
  const ended = !!event.isPast;

  return (
    <div>
      {/* Price headline */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Tickets from</p>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold leading-7 text-brand-accent">{formatPrice(lowestPrice)}</span>
            <span className="text-[11px] text-slate-400">/ person</span>
          </p>
        </div>
        {event.sellingFast && (
          <span className="inline-flex h-5 items-center gap-1.5 rounded-full bg-rose-100 px-2 text-[11px] font-medium text-brand-accent">
            <span className="size-[5px] rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />
            Selling Fast
          </span>
        )}
      </div>

      <div className="my-4 h-px bg-slate-200" />

      {/* Tier picker */}
      <fieldset>
        <legend className="mb-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-700">Select Tier</legend>
        <div className="flex flex-col gap-2">
          {event.tiers.map((t) => {
            const checked = t.id === tier.id;
            return (
              <label
                key={t.id}
                className={`flex cursor-pointer gap-2.5 rounded-lg border px-3 py-2.5 lg:py-[8.5px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent/40 ${
                  checked ? "border-brand-accent bg-rose-50" : "border-slate-200 bg-surface hover:border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name={`tier-${event.id}`}
                  className="sr-only"
                  checked={checked}
                  disabled={ended}
                  onChange={() => {
                    onTierChange(t.id);
                    onQuantityChange(Math.min(quantity, maxFor(t)));
                  }}
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full border ${
                    checked ? "border-brand-accent" : "border-slate-500"
                  }`}
                >
                  {checked && <span className="size-[7px] rounded-full bg-brand-accent dark:bg-[#c73f50]" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[13px] font-semibold text-slate-900">{t.name}</span>
                    <span className={`text-[13px] font-semibold ${checked ? "text-brand-accent" : "text-slate-900"}`}>
                      {formatPrice(t.price)}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-slate-500">
                    {t.unavailableReason ? (
                      <span className="font-medium text-brand-accent">{t.unavailableReason}</span>
                    ) : (
                      t.remaining !== undefined && `${t.remaining} passes left`
                    )}
                    {t.description && `${t.unavailableReason || t.remaining !== undefined ? " • " : ""}${t.description}`}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Quantity */}
      <div className="mt-4 flex items-center justify-between">
        <span id={`qty-${event.id}`} className="text-xs font-semibold text-slate-800">Quantity</span>
        <div
          role="group"
          aria-labelledby={`qty-${event.id}`}
          className="flex items-center rounded-full bg-rose-50 p-0.5"
        >
          <button
            type="button"
            onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
            disabled={!!blocked || quantity <= 1}
            aria-label="Decrease quantity"
            className="grid size-8 lg:size-7 place-items-center rounded-full text-slate-500 transition hover:bg-rose-100 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default"
          >
            <Minus className="size-3" />
          </button>
          <output className="w-8 text-center text-[13px] font-semibold text-slate-900" aria-live="polite">
            {quantity}
          </output>
          <button
            type="button"
            onClick={() => onQuantityChange(Math.min(maxQty, quantity + 1))}
            disabled={!!blocked || quantity >= maxQty}
            aria-label="Increase quantity"
            className="grid size-8 lg:size-7 place-items-center rounded-full bg-surface text-slate-900 shadow-sm transition hover:text-brand-accent disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <Plus className="size-3 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Breakdown */}
      <dl className="mt-3 space-y-1 border-t border-slate-200 pt-2 text-[11px]">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">
            Subtotal ({tier.name} × {quantity})
          </dt>
          <dd className="font-semibold text-slate-900">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Convenience Fee</dt>
          <dd className="text-slate-700">{formatPrice(platformFee)}</dd>
        </div>
      </dl>
      <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-1.5">
        <span className="text-base leading-6 font-semibold text-slate-900">Total Amount</span>
        <span className="text-[17px] font-bold text-brand-accent">{formatPrice(total)}</span>
      </div>

      {blocked ? (
        <button
          type="button"
          disabled
          className="mt-[18px] flex h-11 lg:h-[38px] w-full items-center justify-center rounded-full bg-slate-200 text-sm lg:text-xs font-semibold text-slate-500 cursor-not-allowed"
        >
          {blocked}
        </button>
      ) : (
        <Link
          href={checkoutHref}
          className="mt-[18px] flex h-11 lg:h-[38px] w-full items-center justify-center rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] text-sm lg:text-xs font-semibold text-white shadow-md transition hover:opacity-95 active:scale-[0.99]"
        >
          Buy Tickets
        </Link>
      )}

      <p className="mt-4 text-center text-[11px] text-slate-500">
        {ended ? "This event has ended" : <>Sales close: <span className="text-slate-700">{formatDay(event.salesCloseAt)}, {formatTime(event.salesCloseAt)}</span></>}
      </p>
      <p className="mt-1 flex items-center justify-center gap-1 text-[11px] font-medium text-brand-accent">
        <Shield className="size-3" aria-hidden="true" />
        100% TixOZA Buyer Guarantee &amp; Entry Shield
      </p>
    </div>
  );
}

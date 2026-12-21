"use client";

import { useState } from "react";
import { IndianRupee } from "lucide-react";
import type { PlatformFeeTier } from "@/lib/api/platform";

/** Whole rupees stay whole; paise always show two digits (₹4,495.50, not ₹4,495.5). */
const inr = (n: number) => {
  const digits = Number.isInteger(n) ? 0 : 2;
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

/** The highest band that starts at or below the price (bands are sorted by min_amount). */
const tierFor = (tiers: PlatformFeeTier[], price: number) =>
  [...tiers].reverse().find((t) => price >= t.min_amount) ?? tiers[0];

const PRESETS = [499, 999, 1499];

export function FeeCalculator({ tiers }: { tiers: PlatformFeeTier[] }) {
  const [price, setPrice] = useState(999);
  const [quantity, setQuantity] = useState(100);

  const tier = tierFor(tiers, price);
  const rate = price > 0 && tier ? Number(tier.percentage) : 0;
  const gross = price * quantity;
  const fee = Math.round(gross * rate) / 100;

  return (
    <div className="w-full rounded-[20px] bg-surface border border-hex-f3d3da p-5 sm:p-6 shadow-[0px_12px_32px_-12px_rgba(66,24,36,0.18)]">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-slate-900 text-base font-semibold">Earnings calculator</h3>
        <span className="rounded-full bg-brand-pink px-2.5 py-1 text-[11px] font-semibold text-brand-accent">
          {rate}% fee
        </span>
      </div>

      <label className="mt-5 block text-xs font-medium text-neutral-500" htmlFor="fee-price">
        Ticket price
      </label>
      <div className="mt-1.5 flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 focus-within:border-brand-accent focus-within:ring-1 focus-within:ring-brand-accent">
        <IndianRupee className="size-4 text-neutral-400" />
        <input
          id="fee-price"
          type="number"
          inputMode="numeric"
          min={0}
          value={price || ""}
          placeholder="e.g. 499"
          onChange={(e) => setPrice(Math.max(0, Number(e.target.value) || 0))}
          className="w-full bg-transparent text-sm font-medium text-slate-900 outline-none"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPrice(p)}
            className={`inline-flex h-8 items-center rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer sm:h-auto sm:px-3 sm:py-1 ${
              price === p
                ? "border-brand-accent bg-brand-pink text-brand-accent"
                : "border-slate-200 text-neutral-600 hover:border-brand-accent/50"
            }`}
          >
            {inr(p)}
          </button>
        ))}
      </div>

      <label className="mt-4 flex items-center justify-between text-xs font-medium text-neutral-500" htmlFor="fee-qty">
        <span>Tickets sold</span>
        <span className="text-sm font-semibold text-slate-900">{quantity.toLocaleString("en-IN")}</span>
      </label>
      <input
        id="fee-qty"
        type="range"
        min={10}
        max={2000}
        step={10}
        value={quantity}
        onChange={(e) => setQuantity(Number(e.target.value))}
        className="mt-2 w-full accent-brand-accent cursor-pointer"
      />

      <dl className="mt-5 space-y-2.5 border-t border-dashed border-slate-200 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-neutral-500">Ticket sales</dt>
          <dd className="font-medium text-slate-900">{inr(gross)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">Platform fee ({rate}%)</dt>
          <dd className="font-medium text-slate-900">− {inr(fee)}</dd>
        </div>
        <div className="flex items-end justify-between rounded-xl bg-brand-pink px-3.5 py-3">
          <dt className="text-sm font-semibold text-brand-deep">You receive</dt>
          <dd className="text-xl font-extrabold text-brand-accent">{inr(gross - fee)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[11px] leading-4 text-neutral-400">
        Estimate before applicable taxes and payment gateway charges.
      </p>
    </div>
  );
}

"use client";

import React from "react";
import { CreditCard, FileCheck2, Gauge, History, Landmark, Lock, QrCode, ShieldCheck, Wallet, Zap } from "lucide-react";
import type { PaymentMethodId } from "@/data/checkout";

interface MethodDef {
  id: PaymentMethodId;
  title: string;
  icon: React.ElementType;
  /** Pill badges next to the title */
  pills?: { label: string; tone: "brand" | "plain" }[];
  /** Plain small caption next to the title */
  caption?: string;
  description: string;
  /** Narrow description column, as in the design's UPI card */
  narrow?: boolean;
  footer?: { left: string; right: string };
}

const METHODS: MethodDef[] = [
  {
    id: "razorpay",
    title: "Razorpay",
    icon: Zap,
    pills: [
      { label: "Recommended", tone: "brand" },
      { label: "Instant Refund Eligible", tone: "plain" },
    ],
    description:
      "All-in-one payment gateway supporting smart checkouts, auto-retry, and instant settlement.",
    footer: { left: "Fast checkout with saved credentials", right: "Zero Gateway Fee" },
  },
  {
    id: "upi",
    title: "UPI",
    icon: QrCode,
    pills: [{ label: "0% Surcharge", tone: "brand" }],
    description: "Google Pay, PhonePe, Paytm, BHIM or any UPI ID / QR code.",
    narrow: true,
  },
  {
    id: "card",
    title: "Credit / Debit Cards",
    icon: CreditCard,
    caption: "Visa, Mastercard, RuPay",
    description: "Domestic and international cards supported with RBI-compliant tokenization.",
  },
  {
    id: "netbanking",
    title: "Net Banking",
    icon: Landmark,
    pills: [{ label: "50+ Indian Banks", tone: "brand" }],
    description: "Direct authentication via HDFC, ICICI, SBI, Axis, Kotak, and more.",
  },
  {
    id: "wallet",
    title: "Wallets",
    icon: Wallet,
    caption: "Amazon Pay, Mobikwik, Airtel",
    description: "One-tap authorization with linked digital cash balances.",
  },
];

interface PaymentMethodsProps {
  value: PaymentMethodId;
  onChange: (id: PaymentMethodId) => void;
}

export function PaymentMethods({ value, onChange }: PaymentMethodsProps) {
  return (
    <section aria-labelledby="method-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-brand-accent">Payment Gateway</p>
          <h2 id="method-title" className="mt-0.5 text-base leading-6 font-semibold text-slate-900">
            Select Payment Method
          </h2>
        </div>
        <p className="flex shrink-0 items-center gap-1 text-xs text-slate-600">
          <ShieldCheck className="size-3.5 text-brand-accent" aria-hidden="true" />
          100% Buyer Protected
        </p>
      </div>
      <p className="mt-[7px] text-xs text-slate-500">All transactions are tokenized, end-to-end encrypted with zero friction.</p>

      <div role="radiogroup" aria-labelledby="method-title" className="mt-[21px] flex flex-col gap-3">
        {METHODS.map((m) => {
          const checked = m.id === value;
          const Icon = m.icon;
          return (
            <label
              key={m.id}
              className={`relative block cursor-pointer rounded-[10px] border p-[15px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent/40 ${
                checked ? "border-rose-300 bg-[#FDE8EE]" : "border-slate-200 bg-white hover:border-rose-200"
              }`}
            >
              <input
                type="radio"
                name="payment-method"
                value={m.id}
                checked={checked}
                onChange={() => onChange(m.id)}
                className="sr-only"
              />
              <div className="flex gap-3">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-lg border ${
                    checked ? "border-rose-200 bg-white" : "border-rose-200 bg-rose-50"
                  }`}
                >
                  <Icon className="size-[18px] text-brand-accent" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 pr-8">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-base font-semibold text-slate-900">{m.title}</span>
                    {m.pills?.map((p) => (
                      <span
                        key={p.label}
                        className={`inline-flex h-[18px] items-center rounded-full px-2 text-[10px] ${
                          p.tone === "brand" ? "bg-rose-100 font-medium text-brand-accent" : "bg-white text-slate-600"
                        }`}
                      >
                        {p.label}
                      </span>
                    ))}
                    {m.caption && <span className="text-[10px] text-slate-600">{m.caption}</span>}
                  </p>
                  <p
                    className={`mt-1 text-slate-600 ${
                      m.footer ? "text-sm leading-[18px] max-w-[300px]" : "text-xs leading-[18px] max-w-[240px]"
                    } ${m.narrow ? "sm:max-w-[112px]" : ""}`}
                  >
                    {m.description}
                  </p>
                </div>
              </div>
              {m.footer && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 leading-4">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <Gauge className="size-3.5 text-brand-accent" aria-hidden="true" />
                    {m.footer.left}
                  </span>
                  <span className="text-[13px] font-medium text-brand-accent">{m.footer.right}</span>
                </div>
              )}

              {/* Radio indicator */}
              <span
                aria-hidden="true"
                className={`absolute right-[15px] top-[15px] grid size-5 place-items-center rounded-full border-[1.5px] ${
                  checked ? "border-brand-accent" : "border-brand-accent/70"
                }`}
              >
                {checked && <span className="size-2 rounded-full bg-brand-accent" />}
              </span>
            </label>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg bg-rose-50 px-4 py-3 sm:h-10 sm:py-0 text-xs font-medium text-slate-800">
        <li className="flex items-center gap-2">
          <Lock className="size-4 text-brand-accent" aria-hidden="true" />
          256-Bit SSL Encrypted Link
        </li>
        <li className="flex items-center gap-2">
          <FileCheck2 className="size-4 text-brand-accent" aria-hidden="true" />
          RBI Tokenized Storage
        </li>
        <li className="flex items-center gap-2">
          <History className="size-4 text-brand-accent" aria-hidden="true" />
          Instant Failed Settle Refund
        </li>
      </ul>
    </section>
  );
}

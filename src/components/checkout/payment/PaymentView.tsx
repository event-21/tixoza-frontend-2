"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { formatPrice } from "@/data/events";
import { PAYMENT_METHOD_LABELS, type CheckoutOrder, type PaymentMethodId } from "@/data/checkout";
import { findPromo, priceOrder, pricingRules } from "@/lib/pricing";
import { CheckoutSteps } from "../CheckoutSteps";
import { PaymentMethods } from "./PaymentMethods";
import { PaymentSummary, type PayButtonState } from "./PaymentSummary";
import { CancelledPanel, FailedPanel, ProcessingPanel } from "./PaymentStatus";

type Mode = "select" | "processing" | "success" | "failed" | "cancelled";

const PREVIEW_TABS: { mode: Mode; label: string }[] = [
  { mode: "select", label: "1. Method Selection" },
  { mode: "processing", label: "2. Processing" },
  { mode: "success", label: "3. Success" },
  { mode: "failed", label: "4. Failed / Retry" },
  { mode: "cancelled", label: "5. Cancelled" },
];

/** Simulated gateway timings until Razorpay is integrated */
const STEP_MS = 900;

interface PaymentViewProps {
  order: CheckoutOrder;
  /** Promo code string; resolved client-side because PromoCode holds functions */
  promoCode: string | null;
  /** Shows the design's state switcher (demo orders and non-production builds) */
  showPreview: boolean;
}

export function PaymentView({ order, promoCode, showPreview }: PaymentViewProps) {
  const router = useRouter();
  const { event, lines } = order;
  const promo = promoCode ? findPromo(promoCode) : null;
  const [mode, setMode] = useState<Mode>("select");
  const [method, setMethod] = useState<PaymentMethodId>("razorpay");
  const [step, setStep] = useState(0);
  const timers = useRef<number[]>([]);

  const ticketCount = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = lines.reduce((sum, l) => sum + l.tier.price * l.qty, 0);
  const price = priceOrder(subtotal, ticketCount, promo, pricingRules(event));

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const confirmationUrl = () =>
    `/checkout/confirmation?booking=${order.bookingId}&event=${encodeURIComponent(event.id)}&items=${lines
      .map((l) => `${l.tier.id}:${l.qty}`)
      .join(",")}&method=${method}${promo ? `&promo=${promo.code}` : ""}`;

  const goTo = (next: Mode) => {
    clearTimers();
    if (next === "success") {
      setMode("success");
      router.push(confirmationUrl());
      return;
    }
    setStep(next === "processing" ? 1 : 0);
    setMode(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startPayment = () => {
    clearTimers();
    setMode("processing");
    setStep(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
    timers.current = [
      window.setTimeout(() => setStep(1), STEP_MS),
      window.setTimeout(() => setStep(2), STEP_MS * 2),
      window.setTimeout(() => {
        setMode("success");
        router.push(confirmationUrl());
      }, STEP_MS * 3),
    ];
  };

  const buttonState: PayButtonState =
    mode === "select" ? "idle" : mode === "processing" ? "processing" : mode === "success" ? "paid" : "hidden";

  return (
    <>
      <CheckoutSteps current={mode === "success" ? 3 : 2} bookingId={order.bookingId} />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[29px] pb-32 lg:pb-[51px]">
        {showPreview && (
          <div className="mb-6 sm:mb-[31px] flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-900">
              <SlidersHorizontal className="size-3.5 text-brand-accent" aria-hidden="true" />
              Preview Checkout State
            </p>
            <div
              role="tablist"
              aria-label="Preview checkout state"
              className="-mx-4 flex gap-1.5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0"
            >
              {PREVIEW_TABS.map((t) => (
                <button
                  key={t.mode}
                  type="button"
                  role="tab"
                  aria-selected={mode === t.mode}
                  onClick={() => goTo(t.mode)}
                  className={`h-[27px] shrink-0 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                    mode === t.mode ? "bg-brand-accent text-white" : "bg-rose-100/80 text-slate-700 hover:bg-rose-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,708px)_491px] xl:gap-[41px]">
          <div className="min-w-0">
            {mode === "select" && <PaymentMethods value={method} onChange={setMethod} />}
            {mode === "processing" && <ProcessingPanel methodLabel={PAYMENT_METHOD_LABELS[method]} step={step} />}
            {mode === "success" && <ProcessingPanel methodLabel={PAYMENT_METHOD_LABELS[method]} step={3} />}
            {mode === "failed" && <FailedPanel onRetry={startPayment} onChangeMethod={() => goTo("select")} />}
            {mode === "cancelled" && <CancelledPanel eventId={event.id} onResume={() => goTo("select")} />}
          </div>

          <aside aria-label="Payment summary" className="lg:sticky lg:top-[76px]">
            <PaymentSummary
              event={event}
              lines={lines}
              price={price}
              promo={promo}
              buttonState={buttonState}
              onPay={startPayment}
            />
          </aside>
        </div>
      </div>

      {/* Mobile / tablet pay bar */}
      {(mode === "select" || mode === "processing") && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] text-slate-500">Pay via {PAYMENT_METHOD_LABELS[method]}</p>
              <p className="text-lg font-bold leading-6 text-brand-accent">{formatPrice(price.total)}</p>
            </div>
            <button
              type="button"
              onClick={startPayment}
              disabled={mode === "processing"}
              className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-[linear-gradient(97deg,#6b0f2a_0%,#C73F50_100%)] px-8 text-sm font-semibold text-white shadow-md transition active:scale-[0.98] disabled:opacity-85 cursor-pointer"
            >
              {mode === "processing" && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {mode === "processing" ? "Processing…" : "Payment"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

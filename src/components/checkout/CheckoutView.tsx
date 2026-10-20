"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Loader2, MessageSquareText, ShieldAlert } from "lucide-react";
import { LoginModal } from "@/components/ui/LoginModal";
import { formatPrice } from "@/data/events";
import { CURRENT_USER, type CheckoutOrder } from "@/data/checkout";
import { findPromo, priceOrder, pricingRules, type PromoCode } from "@/lib/pricing";
import { CheckoutSteps } from "./CheckoutSteps";
import { AttendeeCard, validateAttendee, type Attendee } from "./AttendeeCard";
import { OrderSummary } from "./OrderSummary";

type Touched = Partial<Record<keyof Attendee, boolean>>;

export function CheckoutView({ order }: { order: CheckoutOrder }) {
  const router = useRouter();
  const { event, lines } = order;

  // One attendee slot per ticket, in order-line order (VIP seats first, as in the design).
  const seatTiers = useMemo(() => lines.flatMap((l) => Array.from({ length: l.qty }, () => l.tier.name)), [lines]);
  const ticketCount = seatTiers.length;

  const [attendees, setAttendees] = useState<Attendee[]>(() =>
    seatTiers.map((_, i) =>
      i === 0
        ? { name: CURRENT_USER.name, email: CURRENT_USER.email, phone: CURRENT_USER.phone }
        : { name: order.guestNames[i - 1] ?? "", email: "", phone: "" }
    )
  );
  const [touched, setTouched] = useState<Touched[]>(() => seatTiers.map(() => ({})));
  const [submitted, setSubmitted] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [promo, setPromo] = useState<PromoCode | null>(() => (order.initialPromo ? findPromo(order.initialPromo) : null));
  const [paying, setPaying] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [focusErrorTick, setFocusErrorTick] = useState(0);
  const formRef = useRef<HTMLDivElement>(null);

  const subtotal = lines.reduce((sum, l) => sum + l.tier.price * l.qty, 0);
  const price = priceOrder(subtotal, ticketCount, promo, pricingRules(event));
  const errors = attendees.map((a, i) => validateAttendee(a, i === 0));
  const formValid = errors.every((e) => Object.keys(e).length === 0) && agreed;

  // After a failed submit, bring the first invalid field into view.
  useEffect(() => {
    if (!focusErrorTick) return;
    const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(#promo)');
    first?.scrollIntoView({ behavior: "smooth", block: "center" });
    first?.focus({ preventScroll: true });
  }, [focusErrorTick]);

  const handlePay = () => {
    setSubmitted(true);
    if (!formValid) {
      setFocusErrorTick((t) => t + 1);
      return;
    }
    setPaying(true);
    const items = lines.map((l) => `${l.tier.id}:${l.qty}`).join(",");
    router.push(
      `/checkout/payment?booking=${order.bookingId}&event=${encodeURIComponent(event.id)}&items=${items}${
        promo ? `&promo=${promo.code}` : ""
      }`
    );
  };

  return (
    <>
      <CheckoutSteps current={1} bookingId={order.bookingId} />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[29px] pb-32 lg:pb-[51px]">
        <div
          ref={formRef}
          className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-y-[31px] xl:grid-cols-[minmax(0,705px)_495px] xl:gap-x-10"
        >
          <div className="min-w-0 lg:col-start-1">
            {/* Signed-in account */}
            <section aria-label="Booking account" className="rounded-xl border border-rose-200/80 bg-white p-4 sm:p-6">
              <div className="flex items-start gap-3 sm:gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-accent text-base font-semibold text-white">
                  {CURRENT_USER.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[17px] font-semibold leading-6 text-slate-900">{CURRENT_USER.name}</span>
                      <span className="inline-flex h-[18px] items-center gap-1 rounded-full bg-rose-100 px-2 text-[11px] font-medium text-brand-accent">
                        <BadgeCheck className="size-3" aria-hidden="true" />
                        Verified Fast-Track
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setLoginOpen(true)}
                      className="shrink-0 text-xs font-semibold text-brand-accent hover:text-brand-deep cursor-pointer"
                    >
                      Switch
                    </button>
                  </div>
                  <p className="mt-0.5 text-sm sm:text-[15px] text-slate-700 break-words">
                    {CURRENT_USER.email}
                    <span className="hidden sm:inline"> • </span>
                    <span className="block sm:inline">{CURRENT_USER.phone}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Attendee Account • Dynamic QR dispatched via WhatsApp &amp; Email
                  </p>
                </div>
              </div>
              <div className="mt-[18px] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <MessageSquareText className="size-3.5 text-brand-accent" aria-hidden="true" />
                  Instant WhatsApp ticket sync enabled
                </span>
                <span className="text-rose-300">Automatic check-in badge ready</span>
              </div>
            </section>

            {/* Attendees */}
            <section aria-labelledby="attendees-title" className="mt-[30px]">
              <div className="flex items-center justify-between gap-3">
                <h2 id="attendees-title" className="text-base font-semibold text-slate-900">
                  Attendee Information
                </h2>
                <span className="text-xs font-semibold text-brand-accent">
                  {ticketCount} {ticketCount === 1 ? "Ticket" : "Tickets"} Reserved
                </span>
              </div>
              <p className="mt-3.5 text-xs leading-[21px] text-slate-500">
                Please enter attendee names as per valid government ID. Digital dynamic QR passes will be dispatched 4
                hours before gates open to prevent secondary scalping.
              </p>

              <div className="mt-[29px] flex flex-col gap-4 sm:gap-[31px]">
                {attendees.map((a, i) => (
                  <AttendeeCard
                    key={i}
                    index={i}
                    total={ticketCount}
                    tierName={seatTiers[i]}
                    value={a}
                    errors={errors[i]}
                    showErrors={submitted ? { name: true, email: true, phone: true } : touched[i]}
                    onChange={(next) => setAttendees((prev) => prev.map((p, j) => (j === i ? next : p)))}
                    onBlur={(f) => setTouched((prev) => prev.map((t, j) => (j === i ? { ...t, [f]: true } : t)))}
                  />
                ))}
              </div>
            </section>

          </div>

          {/* Summary: sticky on desktop; on mobile it sits between attendees and the policy box */}
          <aside aria-label="Order summary" className="lg:sticky lg:top-[76px] lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <OrderSummary
              event={event}
              lines={lines}
              ticketCount={ticketCount}
              price={price}
              promo={promo}
              onPromoChange={setPromo}
              onPay={handlePay}
              paying={paying}
            />
          </aside>

          {/* Policy + consent */}
          <section aria-labelledby="policy-title" className="min-w-0 lg:col-start-1 rounded-xl border border-rose-200/80 bg-white p-4 sm:p-6">
            <h2 id="policy-title" className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <ShieldAlert className="size-[18px] text-brand-accent" aria-hidden="true" />
              Cancellation &amp; Resale Policy
            </h2>
            <p className="mt-[11px] sm:pl-[26px] text-xs leading-5 text-slate-600">
              100% refund available up to 7 days before event commencement. Official face-value ticket resale supported
              securely via TixOZA Fan-to-Fan Marketplace.
            </p>
            <label className="mt-4 flex cursor-pointer items-start gap-3 text-xs leading-5 text-slate-800">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                aria-invalid={(submitted && !agreed) || undefined}
                aria-describedby={submitted && !agreed ? "terms-error" : undefined}
                className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-slate-300 accent-brand-accent"
              />
              <span>
                I have read and agree to TixOZA&apos;s{" "}
                <Link href="/terms" className="text-brand-accent underline">
                  Terms of Service
                </Link>
                , Event Safety Protocols, and{" "}
                <Link href="/refund-policy" className="text-brand-accent underline">
                  Refund Policy
                </Link>
                . I certify that all attendee details are accurate.
              </span>
            </label>
            {submitted && !agreed && (
              <p id="terms-error" className="mt-1.5 pl-7 text-[11px] text-red-600">
                Please accept the terms to continue
              </p>
            )}
            <p className="mt-2 pl-7 text-[10px] text-slate-500">Physical government-issued photo ID required at the gate turnstile.</p>
          </section>
        </div>
      </div>

      {/* Mobile / tablet pay bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-slate-500">
              {ticketCount} {ticketCount === 1 ? "ticket" : "tickets"} • incl. taxes
            </p>
            <p className="text-lg font-bold leading-6 text-brand-accent">{formatPrice(price.total)}</p>
          </div>
          <button
            type="button"
            onClick={handlePay}
            disabled={paying}
            className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-[linear-gradient(97deg,#5a1a2b_0%,#C73F50_100%)] px-8 text-sm font-semibold text-white shadow-md active:scale-[0.98] transition disabled:opacity-80 cursor-pointer"
          >
            {paying && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Payment
          </button>
        </div>
      </div>

      <LoginModal isOpen={loginOpen} initialMode="login" onClose={() => setLoginOpen(false)} />
    </>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { BadgeCheck, Loader2, MessageSquareText, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { LoginModal } from "@/components/ui/LoginModal";
import { formatPrice } from "@/data/events";
import type { CheckoutSelection } from "@/data/checkout";
import { createBooking } from "@/lib/api/attendee";
import type { Profile } from "@/lib/api/auth";
import { apiFieldErrors } from "@/lib/api/client";
import { priceOrder } from "@/lib/pricing";
import { useCurrentUser } from "@/lib/session";
import { CheckoutSteps } from "./CheckoutSteps";
import { AttendeeCard, validateAttendee, type Attendee, type AttendeeErrors } from "./AttendeeCard";
import { OrderSummary } from "./OrderSummary";
import { rememberBooking } from "./orderSession";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";
import { CheckoutSkeleton } from "./CheckoutSkeletons";
import { useStickyBottom } from "@/lib/useStickyBottom";

type Touched = Partial<Record<keyof Attendee, boolean>>;

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

/** Needs the signed-in profile before the form can start, so its fields are prefilled once and stay editable. */
export function CheckoutView({ selection }: { selection: CheckoutSelection }) {
  const me = useCurrentUser();
  if (me.isError) {
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Couldn&apos;t load your account</h1>
        <p className="mt-1 text-sm text-slate-500">Please check your connection and try again.</p>
        <button
          type="button"
          onClick={() => me.refetch()}
          className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!me.data) {
    return <CheckoutSkeleton />;
  }
  return <CheckoutForm key={me.data.id} selection={selection} user={me.data} />;
}

function CheckoutForm({ selection, user }: { selection: CheckoutSelection; user: Profile }) {
  const router = useRouter();
  const { event, lines } = selection;

  const ticketCount = lines.reduce((n, l) => n + l.qty, 0);
  const paidTickets = lines.reduce((n, l) => n + (l.tier.price > 0 ? l.qty : 0), 0);

  const [buyer, setBuyer] = useState<Attendee>({ name: user.name ?? "", email: user.email ?? "", phone: user.phone ?? "" });
  const [touched, setTouched] = useState<Touched>({});
  const [serverErrors, setServerErrors] = useState<AttendeeErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [focusErrorTick, setFocusErrorTick] = useState(0);
  const formRef = useRef<HTMLDivElement>(null);
  const stickyBar = useStickyBottom<HTMLDivElement>();

  const booking = useMutation({ mutationFn: createBooking });
  // Stays on after success: the page is on its way out and a second click would reserve a second order.
  const paying = booking.isPending || booking.isSuccess;

  const subtotal = lines.reduce((sum, l) => sum + l.tier.price * l.qty, 0);
  const price = priceOrder(subtotal, paidTickets, event);
  const errors = { ...validateAttendee(buyer), ...serverErrors };
  const formValid = Object.keys(errors).length === 0 && agreed;
  const refundPolicy = event.policies.find((p) => p.title === "Refund Policy")?.body;

  // After a failed submit, bring the first invalid field into view.
  useEffect(() => {
    if (!focusErrorTick) return;
    const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    first?.scrollIntoView({ behavior: "smooth", block: "center" });
    first?.focus({ preventScroll: true });
  }, [focusErrorTick]);

  const handlePay = () => {
    if (paying) return;
    setSubmitted(true);
    if (!formValid) {
      setFocusErrorTick((t) => t + 1);
      return;
    }
    booking.mutate(
      {
        buyer_email: buyer.email.trim(),
        buyer_name: buyer.name.trim(),
        items: lines.map((l) => ({ ticket_type: l.tier.id, quantity: l.qty })),
      },
      {
        onSuccess: (order) => {
          rememberBooking(order, buyer.phone);
          // Replace, so Back returns to the event instead of a form that would reserve again.
          const next = `/checkout/payment?order=${encodeURIComponent(order.order_code)}`;
          startNavigationProgress(next);
          router.replace(next);
        },
        onError: (err) => {
          const fields = apiFieldErrors(err);
          if (fields.buyer_email || fields.buyer_name) {
            setServerErrors({ email: fields.buyer_email, name: fields.buyer_name });
            setFocusErrorTick((t) => t + 1);
          } else {
            toast.error(err instanceof Error ? err.message : "We couldn't reserve your tickets");
          }
        },
      },
    );
  };

  const tierNames = lines.map((l) => l.tier.name).join(" + ");

  return (
    <>
      <h1 className="sr-only">Checkout: attendee details</h1>
      <CheckoutSteps current={1} />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[29px] pb-32 lg:pb-[51px]">
        <div
          ref={formRef}
          className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-y-[31px] xl:grid-cols-[minmax(0,705px)_495px] xl:gap-x-10"
        >
          <div className="min-w-0 lg:col-start-1">
            {/* Signed-in account */}
            <section aria-label="Booking account" className="rounded-xl border border-rose-200/80 bg-surface p-4 sm:p-6">
              <div className="flex items-start gap-3 sm:gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-base font-semibold text-white">
                  {initialsOf(user.name || user.email)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[17px] font-semibold leading-6 text-slate-900">{user.name || user.email}</span>
                      {user.is_email_verified && (
                        <span className="inline-flex h-[18px] items-center gap-1 rounded-full bg-rose-100 px-2 text-[11px] font-medium text-brand-accent">
                          <BadgeCheck className="size-3" aria-hidden="true" />
                          Verified
                        </span>
                      )}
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
                    {user.email}
                    {user.phone && (
                      <>
                        <span className="hidden sm:inline"> • </span>
                        <span className="block sm:inline">{user.phone}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-[18px] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <MessageSquareText className="size-3.5 text-brand-accent" aria-hidden="true" />
                  Tickets are emailed after payment and appear in My Tickets
                </span>
              </div>
            </section>

            {/* Buyer: the booking API takes one name and email for the whole order. */}
            <section aria-labelledby="attendees-title" className="mt-[30px]">
              <div className="flex items-center justify-between gap-3">
                <h2 id="attendees-title" className="text-base font-semibold text-slate-900">
                  Attendee Information
                </h2>
                <span className="text-xs font-semibold text-brand-accent">
                  {ticketCount} {ticketCount === 1 ? "Ticket" : "Tickets"} Selected
                </span>
              </div>
              <p className="mt-3.5 text-xs leading-[21px] text-slate-500">
                Your tickets aren&apos;t reserved until you continue to payment. Then they&apos;re held for you for about 20 minutes.
              </p>

              <div className="mt-[29px]">
                <AttendeeCard
                  total={ticketCount}
                  tierName={tierNames}
                  value={buyer}
                  errors={errors}
                  showErrors={submitted ? { name: true, email: true, phone: true } : touched}
                  onChange={(next) => {
                    setBuyer(next);
                    setServerErrors({});
                  }}
                  onBlur={(f) => setTouched((prev) => ({ ...prev, [f]: true }))}
                />
              </div>
            </section>
          </div>

          {/* Summary: sticky on desktop; on mobile it sits between attendees and the policy box */}
          <aside aria-label="Order summary" className="lg:sticky lg:top-[76px] lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <OrderSummary event={event} lines={lines} ticketCount={ticketCount} price={price} onPay={handlePay} paying={paying} />
          </aside>

          {/* Policy + consent */}
          <section aria-labelledby="policy-title" className="min-w-0 lg:col-start-1 rounded-xl border border-rose-200/80 bg-surface p-4 sm:p-6">
            <h2 id="policy-title" className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <ShieldAlert className="size-[18px] text-brand-accent" aria-hidden="true" />
              Cancellation &amp; Refund Policy
            </h2>
            {refundPolicy && <p className="mt-[11px] sm:pl-[26px] text-xs leading-5 text-slate-600">{refundPolicy}</p>}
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
                </Link>{" "}
                and{" "}
                <Link href="/terms#cancellations" className="text-brand-accent underline">
                  Refund Policy
                </Link>
                . I certify that my details are accurate.
              </span>
            </label>
            {submitted && !agreed && (
              <p id="terms-error" className="mt-1.5 pl-7 text-[11px] text-red-600">
                Please accept the terms to continue
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Mobile / tablet pay bar */}
      <div ref={stickyBar} className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface/95 px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-slate-500">
              {ticketCount} {ticketCount === 1 ? "ticket" : "tickets"} • incl. fees
            </p>
            <p className="text-lg font-bold leading-6 text-brand-accent">{formatPrice(price.total)}</p>
          </div>
          <button
            type="button"
            onClick={handlePay}
            disabled={paying}
            className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-[linear-gradient(97deg,#5a1a2b_0%,var(--color-brand-accent)_100%)] px-8 text-sm font-semibold text-white shadow-md active:scale-[0.98] transition disabled:opacity-80 cursor-pointer"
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

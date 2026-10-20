import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmationView } from "@/components/checkout/confirmation/ConfirmationView";
import { PAYMENT_METHOD_LABELS, buildOrder, type PaymentMethodId } from "@/data/checkout";
import { resolveEventDetail } from "@/lib/api/events";
import { findPromo, priceOrder, pricingRules } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Booking Confirmed | TixOza",
  robots: { index: false },
};

interface ConfirmationPageProps {
  searchParams: Promise<{ booking?: string; event?: string; items?: string; promo?: string; method?: string }>;
}

export default async function ConfirmationPage({ searchParams }: ConfirmationPageProps) {
  const params = await searchParams;
  const built = buildOrder({ event: params.event, items: params.items }, await resolveEventDetail(params.event));
  const order =
    built && params.booking && /^TX-\d{4}-AHM$/.test(params.booking) ? { ...built, bookingId: params.booking } : built;

  if (!order) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center font-['Roboto',sans-serif]">
        <h1 className="text-xl font-bold text-slate-900">We couldn&apos;t find this booking</h1>
        <p className="mt-2 text-sm text-slate-500">Check My Tickets for your confirmed bookings.</p>
        <Link
          href="/tickets"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] px-6 text-sm font-semibold text-white"
        >
          Go to My Tickets
        </Link>
      </div>
    );
  }

  const promoCode = params.promo ?? order.initialPromo;
  const promo = promoCode ? findPromo(promoCode) : null;
  const ticketCount = order.lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = order.lines.reduce((sum, l) => sum + l.tier.price * l.qty, 0);
  const method = (params.method && params.method in PAYMENT_METHOD_LABELS ? params.method : "razorpay") as PaymentMethodId;

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <ConfirmationView
        event={order.event}
        lines={order.lines}
        price={priceOrder(subtotal, ticketCount, promo, pricingRules(order.event))}
        promoCode={promo?.code ?? null}
        bookingId={order.bookingId}
        methodLabel={PAYMENT_METHOD_LABELS[method]}
      />
    </div>
  );
}

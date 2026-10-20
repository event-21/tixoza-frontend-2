import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PaymentView } from "@/components/checkout/payment/PaymentView";
import { buildOrder } from "@/data/checkout";
import { resolveEventDetail } from "@/lib/api/events";

export const metadata: Metadata = {
  title: "Checkout · Payment | TixOza",
  robots: { index: false },
};

interface PaymentPageProps {
  searchParams: Promise<{ booking?: string; event?: string; items?: string; promo?: string }>;
}

export default async function PaymentPage({ searchParams }: PaymentPageProps) {
  const params = await searchParams;
  const built = buildOrder({ event: params.event, items: params.items }, await resolveEventDetail(params.event));
  // Keep the booking ID shown on the details step so it doesn't change between steps.
  const order =
    built && params.booking && /^TX-\d{4}-AHM$/.test(params.booking) ? { ...built, bookingId: params.booking } : built;

  if (!order) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center font-['Roboto',sans-serif]">
        <h1 className="text-xl font-bold text-slate-900">This order is no longer available</h1>
        <p className="mt-2 text-sm text-slate-500">The event or ticket tier could not be found. Please pick your tickets again.</p>
        <Link
          href="/events"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] px-6 text-sm font-semibold text-white"
        >
          Browse events
        </Link>
      </div>
    );
  }

  // The demo order arrives with its promo pre-applied, matching the design.
  const promoCode = params.promo ?? order.initialPromo;

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <PaymentView
        order={order}
        promoCode={promoCode}
        showPreview={order.isDemo || process.env.NODE_ENV !== "production"}
      />
    </div>
  );
}

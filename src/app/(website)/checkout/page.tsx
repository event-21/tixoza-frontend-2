import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { buildOrder } from "@/data/checkout";
import { resolveEventDetail } from "@/lib/api/events";

export const metadata: Metadata = {
  title: "Checkout · Attendee Details | TixOza",
  robots: { index: false },
};

interface CheckoutPageProps {
  searchParams: Promise<{ event?: string; tier?: string; qty?: string; items?: string }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const order = buildOrder(params, await resolveEventDetail(params.event));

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

  return (
    <div className="w-full bg-white font-['Roboto',sans-serif]">
      <CheckoutView order={order} />
    </div>
  );
}

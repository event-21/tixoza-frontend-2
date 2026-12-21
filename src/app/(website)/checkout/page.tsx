import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CheckoutNotice } from "@/components/checkout/CheckoutNotice";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { selectionFromParams } from "@/data/checkout";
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
  const event = await resolveEventDetail(params.event);
  const selection = event ? selectionFromParams(params, event) : null;

  if (!selection) {
    return (
      <CheckoutNotice
        title="These tickets aren't available"
        text="The event or ticket tier could not be found, or sales have closed. Please pick your tickets again."
        href="/events"
        label="Browse events"
      />
    );
  }

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <CheckoutView selection={selection} />
      </RequireAuth>
    </div>
  );
}

import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CheckoutNotice } from "@/components/checkout/CheckoutNotice";
import { PaymentView } from "@/components/checkout/payment/PaymentView";

export const metadata: Metadata = {
  title: "Checkout · Payment | TixOza",
  robots: { index: false },
};

interface PaymentPageProps {
  searchParams: Promise<{ order?: string }>;
}

export default async function PaymentPage({ searchParams }: PaymentPageProps) {
  const { order } = await searchParams;

  if (!order) {
    return <CheckoutNotice title="This order is no longer available" text="Please pick your tickets again." href="/events" label="Browse events" />;
  }

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <PaymentView key={order} code={order} />
      </RequireAuth>
    </div>
  );
}

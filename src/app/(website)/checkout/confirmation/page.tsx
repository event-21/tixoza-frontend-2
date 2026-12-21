import React from "react";
import type { Metadata } from "next";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CheckoutNotice } from "@/components/checkout/CheckoutNotice";
import { ConfirmationScreen } from "@/components/checkout/confirmation/ConfirmationScreen";

export const metadata: Metadata = {
  title: "Your Booking | TixOza",
  robots: { index: false },
};

interface ConfirmationPageProps {
  searchParams: Promise<{ order?: string }>;
}

export default async function ConfirmationPage({ searchParams }: ConfirmationPageProps) {
  const { order } = await searchParams;

  if (!order) {
    return <CheckoutNotice title="We couldn't find this booking" text="Check My Tickets for your confirmed bookings." href="/tickets" label="Go to My Tickets" />;
  }

  return (
    <div className="w-full bg-surface font-['Roboto',sans-serif]">
      <RequireAuth>
        <ConfirmationScreen key={order} code={order} />
      </RequireAuth>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { AWAITING_PAYMENT, orderToCheckout } from "@/lib/api/attendeeAdapters";
import { ApiError } from "@/lib/api/client";
import { useOrder } from "@/lib/attendeeQueries";
import { CheckoutNotice } from "../CheckoutNotice";
import { readOrderSession } from "../orderSession";
import { ConfirmationView } from "./ConfirmationView";

const CLOSED: Record<string, { title: string; text: string }> = {
  expired: { title: "This reservation expired", text: "The order wasn't paid in time, so no tickets were issued." },
  cancelled: { title: "This order was cancelled", text: "No payment was confirmed for it, so no tickets are valid." },
  refund_pending: { title: "This order was cancelled", text: "Its refund is on the way. You can follow it from My Tickets." },
  refund_failed: { title: "This order was cancelled", text: "Its refund needs attention. Please contact support from the Help Center." },
  refunded: { title: "This order was refunded", text: "The refund has been processed, so its passes are no longer valid." },
};

/** Success and the QR show only when the API says the order is paid. */
export function ConfirmationScreen({ code }: { code: string }) {
  const order = useOrder(code);
  const [booking] = useState(() => readOrderSession(code).booking);
  const view = useMemo(() => (order.data ? orderToCheckout(order.data, booking) : null), [order.data, booking]);

  if (order.error instanceof ApiError && order.error.status === 404) {
    return <CheckoutNotice title="We couldn't find this booking" text="Check My Tickets for your confirmed bookings." href="/tickets" label="Go to My Tickets" />;
  }
  if (order.isError && !view) {
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Couldn&apos;t load your booking</h1>
        <p className="mt-1 text-sm text-slate-500">Please check your connection and try again.</p>
        <button
          type="button"
          onClick={() => order.refetch()}
          className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!view) {
    return (
      <div className="grid min-h-[50vh] place-items-center" aria-busy="true" aria-label="Loading">
        <Loader2 className="size-6 animate-spin text-brand-accent" aria-hidden="true" />
      </div>
    );
  }

  if (view.status === "paid") return <ConfirmationView order={view} />;

  if (AWAITING_PAYMENT.includes(view.status)) {
    return (
      <CheckoutNotice
        title="This order isn't paid yet"
        text="No tickets have been issued. If you've just paid, it can take a moment to confirm."
        href={`/checkout/payment?order=${encodeURIComponent(view.code)}`}
        label="Go to Payment"
      />
    );
  }

  const closed = CLOSED[view.status] ?? { title: "This order isn't confirmed", text: "No valid tickets are attached to it." };
  return <CheckoutNotice {...closed} href="/tickets" label="Go to My Tickets" />;
}

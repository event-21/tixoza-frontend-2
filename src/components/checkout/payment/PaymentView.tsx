"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Timer } from "lucide-react";
import { formatPrice } from "@/data/events";
import { PAYMENT_METHOD_LABELS, type PaymentMethodId } from "@/data/checkout";
import { createPayment, releaseOrder } from "@/lib/api/attendee";
import { CLOSED_ORDER, orderStatus, orderToCheckout } from "@/lib/api/attendeeAdapters";
import { ApiError } from "@/lib/api/client";
import { useOrder } from "@/lib/attendeeQueries";
import { useCurrentUser } from "@/lib/session";
import { CheckoutNotice } from "../CheckoutNotice";
import { CheckoutSteps } from "../CheckoutSteps";
import { idempotencyKeyFor, patchOrderSession, readOrderSession } from "../orderSession";
import { PaymentMethods } from "./PaymentMethods";
import { PaymentSummary, type PayButtonState } from "./PaymentSummary";
import { CancelledPanel, FailedPanel, ProcessingPanel, StillConfirmingPanel } from "./PaymentStatus";
import { loadRazorpay, type RazorpayCheckout } from "./razorpay";
import { formatCountdown, useCountdown } from "./useCountdown";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";
import { CheckoutSkeleton } from "../CheckoutSkeletons";
import { useStickyBottom } from "@/lib/useStickyBottom";

type Mode = "select" | "processing" | "confirming" | "timeout" | "failed" | "cancelled";

const POLL_MS = 2_000;
const POLL_TIMEOUT_MS = 60_000;

/** Razorpay's own method ids; "razorpay" leaves the choice to its window. */
const PREFILL_METHOD: Record<PaymentMethodId, string | undefined> = {
  razorpay: undefined,
  upi: "upi",
  card: "card",
  netbanking: "netbanking",
  wallet: "wallet",
};

const CLOSED_COPY: Record<string, { title: string; text: string }> = {
  expired: { title: "Your reservation expired", text: "The seats were released. Pick your tickets again to book." },
  cancelled: { title: "This order was cancelled", text: "No tickets were issued for it. Pick your tickets again to book." },
  refund_pending: { title: "This order was cancelled", text: "Its refund is on the way. You can follow it from My Tickets." },
  refund_failed: { title: "This order was cancelled", text: "Its refund needs attention. Please contact support from the Help Center." },
  refunded: { title: "This order was refunded", text: "The refund has been processed. You can see it in My Tickets." },
};

export function PaymentView({ code }: { code: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const order = useOrder(code);
  const me = useCurrentUser();
  const [session] = useState(() => readOrderSession(code));

  // A refresh after the gateway said yes must not offer to pay again.
  const [mode, setMode] = useState<Mode>(session.submitted ? "confirming" : "select");
  const [pollRun, setPollRun] = useState(0);
  const [method, setMethod] = useState<PaymentMethodId>("razorpay");
  const [step, setStep] = useState(0);
  const [failure, setFailure] = useState<{ message?: string; reference?: string }>({});
  const starting = useRef(false);
  /** The attempt already ended, so the dismiss that follows closing the window changes nothing. */
  const settled = useRef(false);
  const checkout = useRef<RazorpayCheckout | null>(null);
  const stickyBar = useStickyBottom<HTMLDivElement>();

  const { data, refetch } = order;
  const view = useMemo(() => (data ? orderToCheckout(data, session.booking) : null), [data, session.booking]);
  const status = view?.status;
  const secondsLeft = useCountdown(view?.expiresAt);

  useEffect(() => () => checkout.current?.close(), []);

  useEffect(() => {
    if (status !== "paid") return;
    queryClient.invalidateQueries({ queryKey: ["attendee", "orders"] });
    const next = `/checkout/confirmation?order=${encodeURIComponent(code)}`;
    startNavigationProgress(next);
    router.replace(next);
  }, [status, code, router, queryClient]);

  // The browser's word is never enough: only the order, marked paid by the webhook, confirms a payment.
  useEffect(() => {
    if (mode !== "confirming") return;
    let stopped = false;
    let timer = 0;
    const deadline = Date.now() + POLL_TIMEOUT_MS;
    const tick = async () => {
      const result = await refetch();
      if (stopped) return;
      const latest = result.data ? orderStatus(result.data) : "";
      if (latest === "paid" || CLOSED_ORDER.includes(latest)) return;
      if (Date.now() >= deadline) setMode("timeout");
      else timer = window.setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [mode, pollRun, refetch]);

  const fail = (message?: string, reference?: string) => {
    setFailure({ message, reference });
    setMode("failed");
  };

  const startPayment = async () => {
    if (starting.current || !view) return;
    starting.current = true;
    settled.current = false;
    setStep(0);
    setMode("processing");
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const intent = await createPayment(code, idempotencyKeyFor(code));
      // Free orders are confirmed by this call; the page's paid check takes over from here.
      if (intent.status?.toLowerCase() === "paid") {
        await refetch();
        return;
      }
      const key = intent.provider_key ?? intent.provider_id;
      if (!key || !intent.payment_id) return fail("The payment couldn't be started. Please try again.");

      await loadRazorpay();
      if (!window.Razorpay) return fail("The payment window couldn't be loaded. Please try again.");
      setStep(1);
      const rzp = new window.Razorpay({
        key,
        order_id: intent.payment_id,
        // Razorpay takes paise; the pay response's amount is rupees ("1630.00"). The Razorpay order still fixes what's charged.
        amount: Math.round(Number(intent.amount ?? view.price.total) * 100) || Math.round(view.price.total * 100),
        currency: intent.currency ?? "INR",
        name: "TixOza",
        description: `Order ${code}`,
        prefill: { name: view.buyerName, email: view.buyerEmail, contact: session.phone ?? me.data?.phone ?? undefined, method: PREFILL_METHOD[method] },
        theme: { color: "#C73F50" },
        handler: () => {
          settled.current = true;
          patchOrderSession(code, { submitted: true });
          setStep(2);
          setMode("confirming");
        },
        modal: {
          ondismiss: () => {
            if (settled.current) return;
            setMode("cancelled");
            // A payment finished just before closing still lands here through the paid check.
            void refetch();
          },
        },
      });
      rzp.on("payment.failed", (response) => {
        settled.current = true;
        fail(response.error?.description, response.error?.code);
        rzp.close();
      });
      checkout.current = rzp;
      rzp.open();
    } catch (err) {
      fail(err instanceof Error ? err.message : undefined);
      // An expired or closed order answers 400; re-reading it swaps this panel for the honest state.
      if (err instanceof ApiError && err.status < 500) void refetch();
    } finally {
      starting.current = false;
    }
  };

  if (order.error instanceof ApiError && order.error.status === 404) {
    return <CheckoutNotice title="We couldn't find this order" text="It may belong to another account. Check My Tickets for your bookings." href="/tickets" label="Go to My Tickets" />;
  }
  if (order.isError && !view) {
    return (
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Couldn&apos;t load your order</h1>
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
    return <CheckoutSkeleton label="Loading payment" blocks={4} />;
  }

  const eventHref = view.event.id ? `/events/${view.event.id}` : "/events";
  const closed = status ? CLOSED_COPY[status] : undefined;
  if (closed) {
    return (
      <CheckoutNotice {...closed} href={status === "cancelled" || status === "expired" ? eventHref : "/tickets"} label={status === "cancelled" || status === "expired" ? "Back to Event" : "Go to My Tickets"}>
        {session.submitted && (
          <p className="mt-4 text-xs text-slate-500">
            If money left your account for this order, contact us from the Help Center with order {code}.
          </p>
        )}
      </CheckoutNotice>
    );
  }

  const confirming = mode === "confirming" || mode === "timeout";
  // Checked here as well as on the server so nobody opens a payment window for seats that are gone.
  if (secondsLeft === 0 && !confirming && mode !== "processing") {
    return <CheckoutNotice {...CLOSED_COPY.expired} href={eventHref} label="Back to Event" />;
  }

  const buttonState: PayButtonState =
    status === "paid" ? "paid" : mode === "select" ? "idle" : mode === "processing" || mode === "confirming" ? "processing" : "hidden";

  return (
    <>
      <h1 className="sr-only">Checkout: payment</h1>
      <CheckoutSteps current={2} bookingId={view.code} />

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-[29px] pb-32 lg:pb-[51px]">
        {secondsLeft !== null && !confirming && (
          <p role="timer" className="mb-5 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs text-amber-800">
            <Timer className="size-3.5" aria-hidden="true" />
            Seats held for <span className="font-semibold tabular-nums">{formatCountdown(secondsLeft)}</span>
          </p>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,708px)_491px] xl:gap-[41px]">
          <div className="min-w-0">
            {mode === "select" && <PaymentMethods value={method} onChange={setMethod} />}
            {mode === "processing" && <ProcessingPanel methodLabel={PAYMENT_METHOD_LABELS[method]} step={step} />}
            {mode === "confirming" && <ProcessingPanel methodLabel={PAYMENT_METHOD_LABELS[method]} step={2} />}
            {mode === "timeout" && (
              <StillConfirmingPanel
                onCheckAgain={() => {
                  setPollRun((n) => n + 1);
                  setMode("confirming");
                }}
              />
            )}
            {mode === "failed" && <FailedPanel message={failure.message} reference={failure.reference} onRetry={startPayment} onChangeMethod={() => setMode("select")} />}
            {mode === "cancelled" && (
              <CancelledPanel
                eventId={view.event.id}
                secondsLeft={secondsLeft}
                onResume={() => setMode("select")}
                // Leaving gives the held seats back. The backend refuses (400) if a payment landed meanwhile, so nothing paid is undone.
                onLeave={() => void releaseOrder(code).catch(() => undefined)}
              />
            )}
          </div>

          <aside aria-label="Payment summary" className="lg:sticky lg:top-[76px]">
            <PaymentSummary event={view.event} lines={view.lines} price={view.price} buttonState={buttonState} onPay={startPayment} />
          </aside>
        </div>
      </div>

      {/* Mobile / tablet pay bar */}
      {(mode === "select" || mode === "processing") && (
        <div ref={stickyBar} className="lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-surface/95 px-4 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] text-slate-500">Pay via {PAYMENT_METHOD_LABELS[method]}</p>
              <p className="text-lg font-bold leading-6 text-brand-accent">{formatPrice(view.price.total)}</p>
            </div>
            <button
              type="button"
              onClick={startPayment}
              disabled={mode === "processing"}
              className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-[linear-gradient(97deg,#6b0f2a_0%,var(--color-brand-accent)_100%)] px-8 text-sm font-semibold text-white shadow-md transition active:scale-[0.98] disabled:opacity-85 cursor-pointer"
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

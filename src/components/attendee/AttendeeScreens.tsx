"use client";

// Client loaders for the signed-in pages: fetch with the user's token, adapt, and render the existing views.
import React from "react";
import { notFound } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AccountView } from "@/components/account/AccountView";
import { OrderActions } from "@/components/account/OrderActions";
import { SettingsView } from "@/components/account/SettingsView";
import { NotificationsView } from "@/components/notifications/NotificationsView";
import { OrdersView } from "@/components/orders/OrdersView";
import { NOTIFICATIONS } from "@/data/notifications";
import { SavedEventsView } from "@/components/saved/SavedEventsView";
import { GatePassView } from "@/components/tickets/GatePassView";
import { TicketsView } from "@/components/tickets/TicketsView";
import { ApiError } from "@/lib/api/client";
import { orderToBooking, orderToPass, orderToPaymentOrder, savedToSavedEvent, ticketToPass, toNextPass } from "@/lib/api/attendeeAdapters";
import { useOrder, useOrders, useRefundPreview, useSavedEvents, useTicket } from "@/lib/attendeeQueries";
import { useCurrentUser } from "@/lib/session";

function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center" aria-busy="true" aria-label="Loading">
      <Loader2 className="size-6 animate-spin text-brand-accent" aria-hidden="true" />
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <h1 className="text-lg font-semibold text-slate-900">Couldn&apos;t load this page</h1>
      <p className="mt-1 text-sm text-slate-500">Please check your connection and try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}

const displayName = (user: { name: string; email: string } | undefined) => user?.name || user?.email.split("@")[0] || "you";

export function AccountScreen() {
  const me = useCurrentUser();
  const upcoming = useOrders("upcoming");
  const saved = useSavedEvents();

  if (me.isError) return <LoadError onRetry={() => me.refetch()} />;
  if (!me.data) return <Loading />;

  const next = upcoming.data?.results
    .map((o) => orderToBooking(o, "upcoming"))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  return (
    <AccountView
      user={me.data}
      summary={{
        activeTickets: upcoming.data?.count ?? 0,
        savedEvents: saved.data?.length ?? 0,
        nextPass: toNextPass(next),
      }}
    />
  );
}

export function SavedScreen() {
  const me = useCurrentUser();
  const saved = useSavedEvents();
  if (saved.isError) return <LoadError onRetry={() => saved.refetch()} />;
  if (!saved.data) return <Loading />;
  return <SavedEventsView events={saved.data.map(savedToSavedEvent)} userName={displayName(me.data)} />;
}

export function TicketsScreen() {
  const me = useCurrentUser();
  const upcoming = useOrders("upcoming");
  const past = useOrders("past");
  const cancelled = useOrders("cancelled");
  const queries = [upcoming, past, cancelled];

  if (queries.some((q) => q.isError)) return <LoadError onRetry={() => queries.forEach((q) => q.refetch())} />;
  if (!upcoming.data || !past.data || !cancelled.data) return <Loading />;

  const bookings = [
    ...upcoming.data.results.map((o) => orderToBooking(o, "upcoming")),
    ...past.data.results.map((o) => orderToBooking(o, "past")),
    ...cancelled.data.results.map((o) => orderToBooking(o, "cancelled")),
  ];
  return <TicketsView bookings={bookings} userName={displayName(me.data)} />;
}

/** Orders / Payments: every order across the three order tabs. */
export function OrdersScreen() {
  const me = useCurrentUser();
  const upcoming = useOrders("upcoming");
  const past = useOrders("past");
  const cancelled = useOrders("cancelled");
  const queries = [upcoming, past, cancelled];

  if (queries.some((q) => q.isError)) return <LoadError onRetry={() => queries.forEach((q) => q.refetch())} />;
  if (!upcoming.data || !past.data || !cancelled.data) return <Loading />;

  const orders = [...upcoming.data.results, ...past.data.results, ...cancelled.data.results].map(orderToPaymentOrder);
  return <OrdersView orders={orders} userName={displayName(me.data)} />;
}

export function SettingsScreen() {
  const me = useCurrentUser();
  if (me.isError) return <LoadError onRetry={() => me.refetch()} />;
  if (!me.data) return <Loading />;
  return <SettingsView user={me.data} />;
}

/** Notifications feed. Local data until the notifications API is live. */
export function NotificationsScreen() {
  const me = useCurrentUser();
  const userRef = me.data?.id.replace(/-/g, "").slice(0, 8).toUpperCase() ?? "";
  return <NotificationsView notifications={NOTIFICATIONS} userName={displayName(me.data)} userRef={userRef} />;
}

/** `ticket` (1-based) picks a pass when the order has several tickets. */
/** Gate pass for one ticket by its uuid (QR value), from GET attendee/tickets/{uuid}/. */
export function TicketPassScreen({ uuid }: { uuid: string }) {
  const ticket = useTicket(uuid);
  const t = ticket.data;
  // The refund preview needs the order; only a live pass in a paid order can still be cancelled.
  const preview = useRefundPreview(t?.order_code ?? "", t?.pass_status === "valid" && t.order_status === "paid");

  if (ticket.error instanceof ApiError && ticket.error.status === 404) notFound();
  if (ticket.isError) return <LoadError onRetry={() => ticket.refetch()} />;
  if (!t) return <Loading />;

  const refund = preview.data ? Number(preview.data.breakdown.total_refund_amount) || 0 : undefined;
  const pass = ticketToPass(t, refund);
  return (
    <>
      <GatePassView key={`${pass.qrValue}-${pass.state}`} pass={pass} showPreview={false} />
      <OrderActions code={t.order_code} />
    </>
  );
}

export function GatePassScreen({ orderCode, ticket }: { orderCode: string; ticket: number }) {
  const order = useOrder(orderCode);
  const preview = useRefundPreview(orderCode, !!order.data?.can_cancel);

  if (order.error instanceof ApiError && order.error.status === 404) notFound();
  if (order.isError) return <LoadError onRetry={() => order.refetch()} />;
  if (!order.data) return <Loading />;

  const refund = preview.data ? Number(preview.data.breakdown.total_refund_amount) || 0 : undefined;
  const pass = orderToPass(order.data, Math.max(0, ticket - 1), refund);
  // Unpaid and cancelled-before-payment orders have no passes, but still have a state worth showing.
  if (!pass) {
    return (
      <>
        <div className="mx-auto max-w-2xl px-6 pt-16 pb-6 text-center">
          <h1 className="text-xl font-bold text-slate-900">No passes for this order</h1>
          <p className="mt-2 text-sm text-slate-500">Order {orderCode} has no tickets issued.</p>
        </div>
        <OrderActions code={orderCode} />
      </>
    );
  }
  return (
    <>
      {/* Keyed so a cancel or a switch of pass replaces the view's own state. */}
      <GatePassView key={`${pass.qrValue}-${pass.state}`} pass={pass} showPreview={false} />
      <OrderActions code={orderCode} />
    </>
  );
}

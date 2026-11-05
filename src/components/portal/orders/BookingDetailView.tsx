"use client";

import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, Send } from "lucide-react";
import { CancelBookingModal, type RefundInput } from "@/components/portal/modals/CancelBookingModal";
import { BACKEND_PENDING } from "@/components/portal/ui/DataState";
import { Crumbs, DANGER, DetailHeader, OUTLINE, Stat } from "@/components/portal/ui/DetailKit";
import { createAdminRefund } from "@/lib/api/admin";
import { refundOrganizerOrder, resendOrderTickets } from "@/lib/api/organizers";
import { ORGANIZER_BOOKINGS } from "@/lib/organizer";
import { count, orderStatus, type OrderView } from "@/lib/portal/moneyAdapters";
import { useMoneyRefresh } from "@/lib/portal/moneyQueries";
import { OrderDetailPanels, OrderLoader } from "./OrderDetailPanels";

const failed = (err: unknown, fallback: string) => toast.error(err instanceof Error ? err.message : fallback);

/** The refund both detail pages offer. Only paid orders can be refunded. */
export function useOrderRefund(order: OrderView, admin: boolean) {
  const refresh = useMoneyRefresh();
  return useMutation({
    mutationFn: (input: RefundInput) => (admin ? createAdminRefund(order.code, { reason: input.reason, refund_on_behalf_of: input.refund_on_behalf_of! }) : refundOrganizerOrder(order.code, { reason: input.reason })),
    onSuccess: () => {
      toast.success(`Refund started for ${order.code}`);
      void refresh();
    },
    onError: (err) => failed(err, "The refund didn't go through"),
  });
}

function Booking({ order, admin }: { order: OrderView; admin: boolean }) {
  const [cancelling, setCancelling] = useState(false);
  const refund = useOrderRefund(order, admin);
  const resend = useMutation({
    mutationFn: () => resendOrderTickets(order.code),
    onSuccess: () => toast.success(`E-tickets resent to ${order.email || order.buyer || "the buyer"}`),
    onError: (err) => failed(err, "The tickets couldn't be resent"),
  });
  const status = orderStatus(order.status);
  const paid = order.status === "paid";

  return (
    <>
      <Crumbs items={[{ label: "Platform" }, { label: "Bookings", href: ORGANIZER_BOOKINGS }, { label: "All Bookings", href: ORGANIZER_BOOKINGS }, { label: order.code }]} />
      <DetailHeader title={`Booking ${order.code}`} subtitle={`Booked ${order.date}`}>
        <button type="button" onClick={() => resend.mutate()} disabled={admin || !paid || resend.isPending} title={admin ? BACKEND_PENDING : paid ? undefined : "Only paid orders have tickets to resend"} className={`${OUTLINE} disabled:cursor-not-allowed disabled:opacity-50`}>
          <Send className="size-4" /> {resend.isPending ? "Sending…" : "Resend E-Tickets"}
        </button>
        {paid && (
          <button type="button" onClick={() => setCancelling(true)} className={DANGER}>
            <Ban className="size-4" /> Cancel &amp; Refund
          </button>
        )}
      </DetailHeader>
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Booking summary">
        <Stat label="Amount Paid" value={order.amount} note={order.paymentId || "No payment recorded"} />
        <Stat label="Tickets" value={count(order.ticketCount)} note={order.tickets[0]?.name ?? "—"} />
        <Stat label="Booking Status" value={status.label} note="Order status" tone={status.tone === "danger" ? "danger" : status.tone === "warning" ? "warning" : "success"} />
        <Stat label="Check-in" value={`${order.checkedIn} / ${count(order.ticketCount)}`} note={`Event on ${order.eventDate}`} tone="warning" />
      </section>
      <OrderDetailPanels order={order} timelineTitle="Booking Timeline" customerTitle="Attendee" />
      {cancelling && <CancelBookingModal id={order.code} tickets={count(order.ticketCount)} amount={order.amount} attendee={order.buyer || order.email || "—"} admin={admin} pending={refund.isPending} onClose={() => setCancelling(false)} onConfirm={(input) => refund.mutateAsync(input)} />}
    </>
  );
}

export function BookingDetailView({ id }: { id: string }) {
  return <OrderLoader code={id}>{(order, admin) => <Booking order={order} admin={admin} />}</OrderLoader>;
}

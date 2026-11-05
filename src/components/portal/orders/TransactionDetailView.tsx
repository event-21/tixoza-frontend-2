"use client";

import React, { useState } from "react";
import { Download, Undo2 } from "lucide-react";
import { CancelBookingModal } from "@/components/portal/modals/CancelBookingModal";
import { BACKEND_PENDING } from "@/components/portal/ui/DataState";
import { Crumbs, DANGER, DetailHeader, OUTLINE, Stat } from "@/components/portal/ui/DetailKit";
import { ORGANIZER_FINANCE } from "@/lib/organizer";
import { count, orderStatus, type OrderView } from "@/lib/portal/moneyAdapters";
import { useOrderRefund } from "./BookingDetailView";
import { OrderDetailPanels, OrderLoader } from "./OrderDetailPanels";

function Transaction({ order, admin }: { order: OrderView; admin: boolean }) {
  const [refunding, setRefunding] = useState(false);
  const refund = useOrderRefund(order, admin);
  const status = orderStatus(order.status);

  return (
    <>
      <Crumbs items={[{ label: "Platform" }, { label: "Finance", href: ORGANIZER_FINANCE }, { label: "Transactions", href: ORGANIZER_FINANCE }, { label: order.code }]} />
      <DetailHeader title={`Order ${order.code}`} subtitle={`Booked ${order.date}`}>
        <button type="button" disabled title={BACKEND_PENDING} className={`${OUTLINE} disabled:cursor-not-allowed disabled:opacity-50`}>
          <Download className="size-4" /> Download Invoice
        </button>
        {order.status === "paid" && (
          <button type="button" onClick={() => setRefunding(true)} className={DANGER}>
            <Undo2 className="size-4" /> Issue Refund
          </button>
        )}
      </DetailHeader>
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Transaction summary">
        <Stat label="Amount Paid" value={order.amount} note={status.label} tone={status.tone === "danger" || status.group === "refund" ? "danger" : "success"} />
        <Stat label="Platform Fee" value={order.fee} note="From the payment breakdown" />
        <Stat label="Gateway Fee" value={order.gatewayFee} note="From the payment breakdown" />
        <Stat label="Organizer Payout" value={order.net} note="Net to organizer" tone="warning" />
      </section>
      <OrderDetailPanels order={order} timelineTitle="Payment Timeline" customerTitle="Customer" />
      {refunding && <CancelBookingModal id={order.code} tickets={count(order.ticketCount)} amount={order.amount} attendee={order.buyer || order.email || "—"} admin={admin} pending={refund.isPending} onClose={() => setRefunding(false)} onConfirm={(input) => refund.mutateAsync(input)} />}
    </>
  );
}

/** `id` is an order code: ledger entries have no detail route, so Finance only links the ones tied to an order. */
export function TransactionDetailView({ id }: { id: string }) {
  return <OrderLoader code={id}>{(order, admin) => <Transaction order={order} admin={admin} />}</OrderLoader>;
}

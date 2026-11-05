"use client";

import React, { useState } from "react";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { Download, Undo2 } from "lucide-react";
import { CancelBookingModal } from "@/components/portal/modals/CancelBookingModal";
import { Badge, Crumbs, DANGER, DetailHeader, OUTLINE, PAGE, Stat } from "@/components/portal/ui/DetailKit";
import { deriveOrder, SAMPLE_TRANSACTION, USER_SAMPLE, type OrderDetail } from "@/data/organizerDetails";
import { ORGANIZER_FINANCE } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";
import { OrderDetailPanels } from "./OrderDetailPanels";

export function TransactionDetailView({ id }: { id: string }) {
  const transactions = usePortalStore((s) => s.transactions);
  const users = usePortalStore((s) => s.users);
  const [refunding, setRefunding] = useState(false);
  const [refundedHere, setRefundedHere] = useState(false);

  const index = transactions.findIndex((t) => t.id === id);
  const row = transactions[index];
  const history = USER_SAMPLE.history.find((h) => h.order === id);
  const aarav = users[0]!;
  let order: OrderDetail | undefined;
  if (id === SAMPLE_TRANSACTION.id) {
    order = SAMPLE_TRANSACTION;
  } else if (row) {
    const buyer = users[index % users.length]!;
    order = deriveOrder({
      id,
      amount: row.amount,
      event: row.event,
      organizer: row.organizer,
      date: row.date.replace(" IST", ""),
      method: row.methodLabel,
      customer: { name: buyer.name, userId: `USR-${buyer.id}`, email: buyer.email, phone: "—" },
      subtitle: `Paid via ${row.methodLabel} • ${row.date}`,
    });
  } else if (history) {
    order = deriveOrder({
      id,
      amount: history.amount,
      event: history.event,
      organizer: "—",
      date: history.date,
      tickets: history.tickets,
      customer: { name: aarav.name, userId: `USR-${aarav.id}`, email: aarav.email, phone: USER_SAMPLE.phone },
      subtitle: `Paid via Razorpay • ${history.date}`,
    });
  }
  if (!order) notFound();

  const refunded = refundedHere || row?.status === "refunded" || history?.status === "Refunded";

  const downloadInvoice = () => {
    const lines = [`TixOza invoice (sample)`, `Order: ${order.id}`, `Customer: ${order.customer.name}`, `Event: ${order.event.name}`, ...order.lines.map((l) => `${l.item}: ${l.total}`), `Total paid: ${order.amount}`];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoice-${order.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Sample invoice downloaded");
  };

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Finance", href: ORGANIZER_FINANCE }, { label: "Transactions", href: ORGANIZER_FINANCE }, { label: id }]} />
      <DetailHeader title={`Order ${id}`} subtitle={order.subtitle}>
        <button type="button" onClick={downloadInvoice} className={OUTLINE}>
          <Download className="size-4" /> Download Invoice
        </button>
        {!refunded && (
          <button type="button" onClick={() => setRefunding(true)} className={DANGER}>
            <Undo2 className="size-4" /> Issue Refund
          </button>
        )}
      </DetailHeader>
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Transaction summary">
        <Stat label="Amount Paid" value={order.amount} note={refunded ? "Refunded" : order.amountNote} tone={refunded ? "danger" : "success"} />
        <Stat label="Platform Fee" value={order.fee} note={order.feeNote} />
        <Stat label="GST" value={order.gst} note={order.gstNote} />
        <Stat label="Organizer Payout" value={order.payout} note={order.payoutNote} tone="warning" />
      </section>
      <OrderDetailPanels order={order} timelineTitle="Payment Timeline" customerTitle="Customer" profileLabel="View user profile" paymentStatus={<Badge tone={refunded ? "danger" : "success"}>{refunded ? "Refunded" : "Captured"}</Badge>} />
      {refunding && (
        <CancelBookingModal
          id={id}
          refund
          tickets={order.ticketCount}
          amount={order.amount}
          attendee={order.customer.name}
          onClose={() => setRefunding(false)}
          onConfirm={() => {
            portalActions.refundTransaction(id);
            setRefundedHere(true);
            toast.success(`Refund recorded for ${id}`, { description: "Sample only. No money moves." });
          }}
        />
      )}
    </div>
  );
}

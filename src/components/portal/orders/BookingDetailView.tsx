"use client";

import React, { useState } from "react";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { Ban, Send } from "lucide-react";
import { CancelBookingModal } from "@/components/portal/modals/CancelBookingModal";
import { Badge, Crumbs, DANGER, DetailHeader, OUTLINE, PAGE, Stat } from "@/components/portal/ui/DetailKit";
import { deriveOrder, SAMPLE_BOOKING } from "@/data/organizerDetails";
import type { BookingStatus } from "@/data/organizerBookings";
import { ORGANIZER_BOOKINGS } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";
import { OrderDetailPanels } from "./OrderDetailPanels";

const STATUS: Record<BookingStatus, { label: string; note: string; tone: "success" | "warning" | "danger" | "info" }> = {
  confirmed: { label: "Confirmed", note: "E-tickets issued", tone: "success" },
  pending: { label: "Pending Payment", note: "Awaiting confirmation", tone: "warning" },
  cancelled: { label: "Cancelled", note: "Refund initiated", tone: "danger" },
  checkedin: { label: "Checked-in", note: "Entered at gate", tone: "info" },
};

export function BookingDetailView({ id }: { id: string }) {
  const booking = usePortalStore((s) => s.bookings.find((b) => b.id === id));
  const [cancelling, setCancelling] = useState(false);
  if (!booking) notFound();

  const order =
    id === SAMPLE_BOOKING.id
      ? SAMPLE_BOOKING
      : deriveOrder({
          id,
          amount: booking.amount,
          event: booking.event,
          organizer: booking.organizer,
          date: booking.date,
          tickets: booking.tickets,
          customer: { name: booking.attendee, email: "—", phone: "—" },
          subtitle: `Booked via Tixoza Web • ${booking.date} IST`,
        });
  const status = STATUS[booking.status];
  const checkedIn = booking.status === "checkedin" ? order.ticketCount : 0;

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Bookings", href: ORGANIZER_BOOKINGS }, { label: "All Bookings", href: ORGANIZER_BOOKINGS }, { label: id }]} />
      <DetailHeader title={`Booking ${id}`} subtitle={order.subtitle}>
        <button type="button" onClick={() => toast.success(`E-tickets resent to ${order.customer.name}`, { description: "Sample only. No email is sent." })} className={OUTLINE}>
          <Send className="size-4" /> Resend E-Tickets
        </button>
        {booking.status !== "cancelled" && (
          <button type="button" onClick={() => setCancelling(true)} className={DANGER}>
            <Ban className="size-4" /> Cancel Booking
          </button>
        )}
      </DetailHeader>
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Booking summary">
        <Stat label="Amount Paid" value={order.amount} note={order.amountNote} />
        <Stat label="Tickets" value={String(order.ticketCount)} note={order.ticketName} />
        <Stat label="Booking Status" value={status.label} note={status.note} tone={status.tone === "info" ? "success" : status.tone} />
        <Stat label="Check-in" value={`${checkedIn} / ${order.ticketCount}`} note={`Event on ${order.eventDay}`} tone="warning" />
      </section>
      <OrderDetailPanels order={order} timelineTitle="Booking Timeline" customerTitle="Attendee" profileLabel="View attendee profile" paymentStatus={<Badge tone={booking.status === "cancelled" ? "danger" : "success"}>{booking.status === "cancelled" ? "Refund initiated" : "Captured"}</Badge>} />
      {cancelling && (
        <CancelBookingModal
          id={id}
          tickets={order.ticketCount}
          amount={order.amount}
          attendee={order.customer.name}
          onClose={() => setCancelling(false)}
          onConfirm={() => {
            portalActions.cancelBooking(id);
            toast.success(`${id} cancelled`, { description: "Sample only. No refund is processed." });
          }}
        />
      )}
    </div>
  );
}

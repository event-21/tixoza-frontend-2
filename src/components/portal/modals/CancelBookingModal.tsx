"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput, StatTile, TextArea } from "@/components/portal/ui/Modal";

interface CancelBookingModalProps {
  id: string;
  /** Issue Refund variant, opened from Transaction Details */
  refund?: boolean;
  tickets: number;
  amount: string;
  attendee: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function CancelBookingModal({ id, refund, tickets, amount, attendee, onConfirm, onClose }: CancelBookingModalProps) {
  const [reason, setReason] = useState("Requested by attendee");
  const [message, setMessage] = useState("");
  return (
    <Modal
      title={refund ? `Issue refund for ${id}?` : `Cancel booking ${id}?`}
      subtitle="The attendee will be refunded automatically to the original payment method within 5–7 business days."
      icon={AlertCircle}
      tone="red"
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Keep Booking</ModalButton>
          <ModalButton
            variant="danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Cancel &amp; Refund
          </ModalButton>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Tickets" value={String(tickets)} />
        <StatTile label="Refund amount" value={amount} />
        <StatTile label="Attendee" value={attendee} />
      </div>
      <Field label="Cancellation reason" required>
        <SelectInput value={reason} onChange={(e) => setReason(e.target.value)} options={["Requested by attendee", "Event cancelled", "Duplicate payment", "Fraud review"]} />
      </Field>
      <Field label="Message to attendee">
        <TextArea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Your booking has been cancelled and a refund has been initiated..." />
      </Field>
    </Modal>
  );
}

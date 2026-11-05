"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput, StatTile, TextArea } from "@/components/portal/ui/Modal";
import { refundSchema, validate } from "@/lib/validation";

const REASONS = ["Requested by attendee", "Event cancelled", "Duplicate payment", "Fraud review", "Other"];
const BEHALF = { "On behalf of the user": "user", "On behalf of the organizer": "organizer" } as const;

export interface RefundInput {
  reason: string;
  refund_on_behalf_of?: "organizer" | "user";
}

interface CancelBookingModalProps {
  id: string;
  tickets: string;
  amount: string;
  attendee: string;
  /** Admins also say whose request this is. */
  admin?: boolean;
  pending: boolean;
  /** Stays open if this rejects, so the reason isn't lost. */
  onConfirm: (input: RefundInput) => Promise<unknown>;
  onClose: () => void;
}

export function CancelBookingModal({ id, tickets, amount, attendee, admin, pending, onConfirm, onClose }: CancelBookingModalProps) {
  const [preset, setPreset] = useState("");
  const [details, setDetails] = useState("");
  const [behalf, setBehalf] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    if (!preset) return setError("Choose a reason");
    if (preset === "Other" && !details.trim()) return setError("Describe the reason");
    const reason = preset === "Other" ? details.trim() : [preset, details.trim()].filter(Boolean).join(": ");
    const checked = validate(refundSchema, { reason });
    if (!checked.ok) return setError(checked.errors.reason ?? "Check the reason");
    const onBehalf = BEHALF[behalf as keyof typeof BEHALF];
    if (admin && !onBehalf) return setError("Choose whose behalf this refund is on");
    setError("");
    try {
      await onConfirm({ reason: checked.data.reason, ...(admin && { refund_on_behalf_of: onBehalf }) });
      onClose();
    } catch {
      // The caller has shown the error; the form stays filled in for another try.
    }
  };

  return (
    <Modal
      title={`Refund booking ${id}?`}
      subtitle={admin ? "Admin refunds are approved and processed straight away. This can't be undone." : "This refunds the attendee and voids the tickets. This can't be undone."}
      icon={AlertCircle}
      tone="red"
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose} disabled={pending}>
            Keep Booking
          </ModalButton>
          <ModalButton variant="danger" onClick={submit} disabled={pending}>
            {pending ? "Refunding…" : "Cancel & Refund"}
          </ModalButton>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Tickets" value={tickets} />
        <StatTile label="Order total" value={amount} />
        <StatTile label="Attendee" value={attendee} />
      </div>
      <Field label="Reason" required>
        <SelectInput value={preset} onChange={(e) => setPreset(e.target.value)} placeholder="Choose a reason" options={REASONS} />
      </Field>
      {admin && (
        <Field label="Refund on behalf of" required>
          <SelectInput value={behalf} onChange={(e) => setBehalf(e.target.value)} placeholder="Choose one" options={Object.keys(BEHALF)} />
        </Field>
      )}
      <Field label="Details" required={preset === "Other"}>
        <TextArea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={450} placeholder="Add anything the record should show..." />
      </Field>
      {error && (
        <p role="alert" className="text-xs font-medium text-[#BA1A1A]">
          {error}
        </p>
      )}
    </Modal>
  );
}

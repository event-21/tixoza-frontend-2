"use client";

// Modal 30 "Cancel this event?": cancels the event and refunds every paid order (cancel_event: true).
import React, { useState } from "react";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";
import { EventMiniCard } from "@/components/organizer-flow/ui/modal";
import { useCancelEvent } from "@/lib/organizer-flow/event";
import { reasonSchema, validate } from "@/lib/validation";
import { ActionDialog, ReasonField, errorText } from "./ActionDialog";

export function CancelEventModal({ eventId, title, meta, image, onClose }: { eventId: string; title: string; meta: string; image?: string | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const cancel = useCancelEvent(eventId);
  const confirm = () => {
    if (cancel.isPending) return;
    const check = validate(reasonSchema, reason);
    if (!check.ok) return setReasonError(Object.values(check.errors)[0] ?? "Enter a reason");
    cancel.mutate(
      { reason: check.data, cancel_event: true },
      {
        onSuccess: () => {
          toast.success(`${title} cancelled`);
          onClose();
        },
      },
    );
  };
  return (
    <ActionDialog
      title="Cancel this event?"
      icon={TriangleAlert}
      tone="red"
      action="Cancel Event"
      onConfirm={confirm}
      onClose={onClose}
      busy={cancel.isPending}
      error={cancel.isError ? errorText(cancel.error, "The event couldn't be cancelled.") : null}
    >
      <p>All ticket sales will stop and every paid order will be automatically refunded. Attendees will be notified.</p>
      <EventMiniCard title={title} meta={meta} image={image} />
      <ReasonField
        id="cancel-event-reason"
        value={reason}
        onChange={(v) => {
          setReason(v);
          setReasonError("");
        }}
        error={reasonError}
        placeholder="e.g. Venue unavailable on the event date"
      />
    </ActionDialog>
  );
}

"use client";

// Modal 29 "Bulk refund all paid orders?": refunds every paid order and keeps the event (cancel_event: false).
import React, { useState } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { formatINR, plural } from "@/components/organizer-flow/ui/format";
import { toAmount, useCancelEvent, useEventCancelPreview } from "@/lib/organizer-flow/event";
import { reasonSchema, validate } from "@/lib/validation";
import { ActionDialog, ReasonField, errorText } from "./ActionDialog";
import { SkeletonText } from "@/components/ui/skeletons";

export function BulkRefundModal({ eventId, paidCount: loadedCount, paidTotal: loadedTotal, onClose }: { eventId: string; paidCount: number; paidTotal: number; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const refund = useCancelEvent(eventId);
  // The server's count and refund total win over the figures worked out from the loaded orders.
  const preview = useEventCancelPreview(eventId);
  const paidCount = toAmount(preview.data?.paid_orders) ?? loadedCount;
  const paidTotal = toAmount(preview.data?.refund_total) ?? loadedTotal;
  const confirm = () => {
    if (refund.isPending || !paidCount) return;
    const check = validate(reasonSchema, reason);
    if (!check.ok) return setReasonError(Object.values(check.errors)[0] ?? "Enter a reason");
    refund.mutate(
      { reason: check.data, cancel_event: false },
      {
        onSuccess: () => {
          toast.success(`Refund started for ${plural(paidCount, "paid order")}`);
          onClose();
        },
      },
    );
  };
  return (
    <ActionDialog
      title="Bulk refund all paid orders?"
      icon={RotateCcw}
      tone="amber"
      action="Refund All"
      actionTone="amber"
      onConfirm={confirm}
      onClose={onClose}
      busy={refund.isPending}
      disabled={!paidCount}
      disabledReason="There are no paid orders to refund."
      error={refund.isError ? errorText(refund.error, "The refunds couldn't be started.") : null}
    >
      {preview.isPending ? (
        <SkeletonText lines={2} className="py-1" />
      ) : (
        <p>
          {plural(paidCount, "paid order")} totalling {formatINR(paidTotal)} will be refunded. Buyers will be notified by email.
        </p>
      )}
      <ReasonField
        id="bulk-refund-reason"
        value={reason}
        onChange={(v) => {
          setReason(v);
          setReasonError("");
        }}
        error={reasonError}
        placeholder="e.g. Show rescheduled"
      />
    </ActionDialog>
  );
}

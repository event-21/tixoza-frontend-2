"use client";

// Modal 28 "Refund ₹{amount}?": refunds one paid order to the original payment method. The amount comes from the
// refund preview (what the buyer actually gets back); the order total is shown until it loads.
import React, { useState } from "react";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { formatINR } from "@/components/organizer-flow/ui/format";
import { useOrderRefundPreview, useRefundOrder } from "@/lib/organizer-flow/event";
import { reasonSchema, validate } from "@/lib/validation";
import { ActionDialog, ReasonField, errorText } from "./ActionDialog";

export function RefundOrderModal({ orderCode, amount, buyer, onClose }: { orderCode: string; amount: string | number; buyer: string; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const refund = useRefundOrder();
  const preview = useOrderRefundPreview(orderCode);
  const ineligible = preview.data?.eligible === false;
  const confirm = () => {
    if (refund.isPending || ineligible) return;
    const check = validate(reasonSchema, reason);
    if (!check.ok) return setReasonError(Object.values(check.errors)[0] ?? "Enter a reason");
    refund.mutate(
      { code: orderCode, reason: check.data },
      {
        onSuccess: () => {
          toast.success(`Refund started for ${orderCode}`);
          onClose();
        },
      },
    );
  };
  return (
    <ActionDialog
      title={`Refund ${formatINR(preview.data?.refund_amount ?? amount)}?`}
      icon={RotateCcw}
      tone="amber"
      action="Confirm Refund"
      actionTone="amber"
      onConfirm={confirm}
      onClose={onClose}
      busy={refund.isPending}
      disabled={ineligible}
      disabledReason={preview.data?.reason ?? "This order can't be refunded."}
      error={refund.isError ? errorText(refund.error, "The refund couldn't be started.") : ineligible ? (preview.data?.reason ?? "This order can't be refunded.") : null}
    >
      <p>
        The buyer {buyer || "of this order"} will be refunded to the original payment method within 5–7 working days. Status will change to Refund Pending.
      </p>
      <ReasonField
        id="refund-reason"
        value={reason}
        onChange={(v) => {
          setReason(v);
          setReasonError("");
        }}
        error={reasonError}
        placeholder="e.g. Buyer can't attend"
      />
    </ActionDialog>
  );
}

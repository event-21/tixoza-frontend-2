"use client";

// Modal 27 "Cancel this order?": voids an unpaid or free order and its QR codes without a refund. Paid orders are
// refunded instead (the API answers 400 for them), so the Orders tab only offers Cancel on unpaid or free orders.
import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X } from "lucide-react";
import { plural } from "@/components/organizer-flow/ui/format";
import { cancelOrganizerOrder } from "@/lib/api/organizers";
import { ORG_KEYS } from "@/lib/organizer-flow/keys";
import { reasonSchema, validate } from "@/lib/validation";
import { ActionDialog, ReasonField, errorText } from "./ActionDialog";

export function CancelOrderModal({ orderCode, quantity, onClose }: { orderCode: string; quantity: number | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const qc = useQueryClient();
  const cancel = useMutation({
    mutationFn: (text: string) => cancelOrganizerOrder(orderCode, { reason: text }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ORG_KEYS.orders }), qc.invalidateQueries({ queryKey: ORG_KEYS.order(orderCode) })]),
  });
  const confirm = () => {
    if (cancel.isPending) return;
    const check = validate(reasonSchema, reason);
    if (!check.ok) return setReasonError(Object.values(check.errors)[0] ?? "Enter a reason");
    cancel.mutate(check.data, {
      onSuccess: () => {
        toast.success(`${orderCode} cancelled`);
        onClose();
      },
    });
  };
  return (
    <ActionDialog
      title="Cancel this order?"
      icon={X}
      tone="red"
      action="Cancel Order"
      onConfirm={confirm}
      onClose={onClose}
      busy={cancel.isPending}
      error={cancel.isError ? errorText(cancel.error, "The order couldn't be cancelled.") : null}
    >
      <p>
        Order {orderCode}
        {quantity !== null && ` (${plural(quantity, "ticket")})`} will be cancelled and its QR codes invalidated.
      </p>
      <ReasonField
        id="cancel-order-reason"
        value={reason}
        onChange={(v) => {
          setReason(v);
          setReasonError("");
        }}
        error={reasonError}
        placeholder="e.g. Duplicate booking"
      />
    </ActionDialog>
  );
}

"use client";

// Modal 27 "Cancel this order?". The API has no organizer route to cancel an order without refunding it, so the
// Orders tab keeps its "Cancel" button disabled ("Coming soon") and this dialog calls the stub in missing.ts.
import React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { X } from "lucide-react";
import { plural } from "@/components/organizer-flow/ui/format";
import { ORG_KEYS } from "@/lib/organizer-flow/keys";
import { cancelOrganizerOrder } from "@/lib/organizer-flow/missing";
import { ActionDialog, errorText } from "./ActionDialog";

export function CancelOrderModal({ orderCode, quantity, onClose }: { orderCode: string; quantity: number | null; onClose: () => void }) {
  const qc = useQueryClient();
  const cancel = useMutation({ mutationFn: () => cancelOrganizerOrder(orderCode), onSuccess: () => qc.invalidateQueries({ queryKey: ORG_KEYS.orders }) });
  const confirm = () => {
    if (cancel.isPending) return;
    cancel.mutate(undefined, {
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
    </ActionDialog>
  );
}

"use client";

// Modal 26 "Delete this event?". Refused while the event has paid orders; the API's 400 shows inline.
import React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TriangleAlert } from "lucide-react";
import { EventMiniCard } from "@/components/organizer-flow/ui/modal";
import { organizerDashboardTab } from "@/lib/organizer";
import { useDeleteEvent } from "@/lib/organizer-flow/event";
import { ActionDialog, errorText } from "./ActionDialog";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";

export function DeleteEventModal({
  eventId,
  title,
  meta,
  image,
  hasPaidOrders,
  onClose,
}: {
  eventId: string;
  title: string;
  meta: string;
  image?: string | null;
  hasPaidOrders: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const remove = useDeleteEvent(eventId);
  const confirm = () => {
    if (remove.isPending || hasPaidOrders) return;
    remove.mutate(undefined, {
      onSuccess: () => {
        toast.success(`${title} deleted`);
        startNavigationProgress(organizerDashboardTab("events"));
        router.replace(organizerDashboardTab("events"));
      },
    });
  };
  return (
    <ActionDialog
      title="Delete this event?"
      icon={TriangleAlert}
      tone="red"
      action="Delete Event"
      onConfirm={confirm}
      onClose={onClose}
      busy={remove.isPending}
      disabled={hasPaidOrders}
      disabledReason="Cancel the event and refund its paid orders first."
      error={remove.isError ? errorText(remove.error, "The event couldn't be deleted.") : null}
    >
      <p>This will permanently delete the event, its ticket types, scanners and uploads. This action cannot be undone.</p>
      <EventMiniCard title={title} meta={meta} image={image} />
      <p className="flex items-center gap-2.5 rounded-xl bg-hex-fef2f2 px-4 py-3 text-[13px] font-semibold text-destructive">
        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
        Events with paid orders must be cancelled &amp; refunded first.
      </p>
    </ActionDialog>
  );
}

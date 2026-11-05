"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Send, Trash2 } from "lucide-react";
import { CancelEventModal, ConfirmModal } from "@/components/portal/modals/EventModals";
import { BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { Crumbs, DANGER, DetailHeader, OUTLINE, PAGE, Panel, Stat } from "@/components/portal/ui/DetailKit";
import { updateEvent } from "@/lib/api/organizers";
import { ORGANIZER_EVENTS } from "@/lib/organizer";
import { count, formatDateTime, rupees, statusMeta, type EventDetailData } from "@/lib/portal/eventsAdapters";
import { reportBulk, toastError, useDeleteEvents, useEventWrite, useMyEvent } from "@/lib/portal/eventsQueries";
import { usePortalRole } from "@/lib/session";
import { AnalyticsTab } from "./AnalyticsTab";
import { CheckInTab } from "./CheckInTab";
import { GuestListTab } from "./GuestListTab";
import { MediaTab } from "./MediaTab";
import { ReviewsTab } from "./ReviewsTab";
import { ScannersTab } from "./ScannersTab";
import { TicketsTab } from "./TicketsTab";

const TABS = [
  { id: "tickets", label: "Tickets" },
  { id: "media", label: "Media" },
  { id: "scanners", label: "Scanners" },
  { id: "guests", label: "Guest List" },
  { id: "checkin", label: "Check-in" },
  { id: "analytics", label: "Analytics" },
  { id: "reviews", label: "Reviews" },
  { id: "cancel", label: "Cancel Event" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function CancelTab({ event, onCancel, onDelete }: { event: EventDetailData; onCancel: () => void; onDelete: () => void }) {
  const cancelled = event.status === "cancelled";
  return (
    <div className="space-y-4">
      <Panel title="Cancel this event">
        <div className="space-y-3 p-5">
          <p className="text-[13px] leading-5 text-zinc-800">Cancelling stops sales and refunds every paid order to its original payment method. Ticket holders lose access and this can&apos;t be undone.</p>
          {cancelled ? (
            <BackendNotice>This event has already been cancelled.</BackendNotice>
          ) : (
            <button type="button" onClick={onCancel} className={DANGER}>
              Cancel Event &amp; Refund All Orders
            </button>
          )}
        </div>
      </Panel>
      <Panel title="Delete this event">
        <div className="space-y-3 p-5">
          <p className="text-[13px] leading-5 text-zinc-800">Only events with no orders can be deleted.</p>
          <button type="button" onClick={onDelete} className={OUTLINE}>
            <Trash2 className="size-4" /> Delete Event
          </button>
        </div>
      </Panel>
    </div>
  );
}

function Manage({ event, initialTab }: { event: EventDetailData; initialTab?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>(TABS.some((t) => t.id === initialTab) ? (initialTab as TabId) : "tickets");
  const [modal, setModal] = useState<"cancel" | "delete" | null>(null);
  const submit = useEventWrite(() => updateEvent(event.id, { status: "pending_approval" }));
  const remove = useDeleteEvents();
  const status = statusMeta(event.status);

  const confirmDelete = () =>
    remove.mutate([{ id: event.id, name: event.name }], {
      onSuccess: (result) => {
        reportBulk(result, "deleted");
        if (result.failed.length) return setModal(null);
        router.push(ORGANIZER_EVENTS);
      },
    });

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Event Management", href: ORGANIZER_EVENTS }, { label: "Manage Event" }]} />
      <DetailHeader title={event.name} subtitle={`${formatDateTime(event.startAt, event.timezone)}${event.venue ? ` • ${event.venue}` : ""}`}>
        <span className={`flex h-[22px] items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ${status.pill}`}>
          <span className={`size-1.5 rounded-full ${status.dot}`} />
          {status.label}
        </span>
        <Link href={`/organizer/events/${encodeURIComponent(event.id)}/edit`} className={OUTLINE}>
          <Pencil className="size-4" /> Edit
        </Link>
        {event.status === "draft" && (
          <button
            type="button"
            disabled={submit.isPending}
            onClick={() => submit.mutate(undefined, { onSuccess: () => toast.success(`${event.name} submitted for review`), onError: (err) => toastError(err) })}
            className="flex h-10 items-center gap-1.5 rounded-md bg-brand-accent px-4 text-sm font-medium text-white hover:bg-[#b23546] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            <Send className="size-4" /> {submit.isPending ? "Submitting..." : "Submit for Review"}
          </button>
        )}
      </DetailHeader>

      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Event metrics">
        <Stat label="Tickets Sold" value={count(event.sold)} note={`of ${count(event.capacity)} capacity`} />
        <Stat label="Revenue" value={rupees(event.revenue)} note="Total for this event" />
        <Stat label="Page Views" value={count(event.views)} note="All time" />
        <Stat label="Unique Visitors" value={count(event.visitors)} note="All time" />
      </section>

      <div role="tablist" aria-label="Manage event" className="mt-5 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`h-[30px] shrink-0 rounded-md px-3.5 text-xs font-semibold cursor-pointer ${tab === t.id ? "bg-brand-accent text-white" : "border border-[#E4E4E7] bg-white text-[#6C6C6C] hover:bg-zinc-50"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4" role="tabpanel">
        {tab === "tickets" && <TicketsTab eventId={event.id} />}
        {tab === "media" && <MediaTab event={event} />}
        {tab === "scanners" && <ScannersTab eventId={event.id} />}
        {tab === "guests" && <GuestListTab eventId={event.id} />}
        {tab === "checkin" && <CheckInTab eventId={event.id} />}
        {tab === "analytics" && <AnalyticsTab eventId={event.id} />}
        {tab === "reviews" && <ReviewsTab eventId={event.id} />}
        {tab === "cancel" && <CancelTab event={event} onCancel={() => setModal("cancel")} onDelete={() => setModal("delete")} />}
      </div>

      {modal === "cancel" && <CancelEventModal event={{ id: event.id, name: event.name, sold: event.sold }} onClose={() => setModal(null)} />}
      {modal === "delete" && (
        <ConfirmModal title={`Delete “${event.name}”?`} subtitle="This can't be undone." confirmLabel="Delete Event" pending={remove.isPending} onConfirm={confirmDelete} onClose={() => setModal(null)}>
          <p className="text-[13px] leading-5 text-zinc-800">The server refuses this if the event has any orders. Cancel the event instead in that case.</p>
        </ConfirmModal>
      )}
    </div>
  );
}

export function EventManageView({ id, initialTab }: { id: string; initialTab?: string }) {
  const role = usePortalRole();
  const event = useMyEvent(id);
  if (role === "admin") {
    return (
      <div className={PAGE}>
        <BackendNotice>Managing tickets, media and scanners is an organizer action. Admins can review this event from Event Review.</BackendNotice>
      </div>
    );
  }
  return <DataState query={event}>{event.data && <Manage event={event.data} initialTab={initialTab} />}</DataState>;
}

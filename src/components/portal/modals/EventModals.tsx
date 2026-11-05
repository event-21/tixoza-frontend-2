"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, ArrowLeftRight, Check, X } from "lucide-react";
import { BACKEND_PENDING, BackendNotice } from "@/components/portal/ui/DataState";
import { Field, Modal, ModalButton, SelectInput, StatTile, TextArea } from "@/components/portal/ui/Modal";
import { count, REJECT_STATUS, statusMeta } from "@/lib/portal/eventsAdapters";
import { reportBulk, useCancelEvent, useChangeEventStatus, type Named } from "@/lib/portal/eventsQueries";
import { reasonSchema, validate } from "@/lib/validation";

interface StatusChoice {
  value: string;
  label: string;
  note: string;
  tag: string;
  tagCls: string;
}

// "cancelled" stays out of the admin list: the API doesn't say that status refunds orders the way the cancel route does.
const ADMIN_STATUSES: StatusChoice[] = [
  { value: "published", label: "Published", note: "Visible to buyers and open for booking", tag: "Live", tagCls: "bg-emerald-50 text-emerald-700" },
  { value: "draft", label: "Draft / Staging", note: "Hidden — organizer can keep editing", tag: "Draft", tagCls: "bg-zinc-100 text-zinc-600" },
  { value: "unpublished", label: "Unpublished", note: "Taken off the marketplace", tag: "Hold", tagCls: "bg-amber-50 text-amber-700" },
];
const ORGANIZER_STATUSES: StatusChoice[] = [
  { value: "pending_approval", label: "Submit for Review", note: "Sends the event to the TixOza team for approval", tag: "Review", tagCls: "bg-[#FFDADC] text-[#8A1C32]" },
  { value: "draft", label: "Draft / Staging", note: "Hidden — you can keep editing", tag: "Draft", tagCls: "bg-zinc-100 text-zinc-600" },
];

export function ChangeStatusModal({ events, role, onClose, onDone }: { events: Named[]; role: "admin" | "organizer"; onClose: () => void; onDone: (failedIds: string[]) => void }) {
  const choices = role === "admin" ? ADMIN_STATUSES : ORGANIZER_STATUSES;
  const [status, setStatus] = useState(choices[0]!.value);
  const change = useChangeEventStatus();
  const n = events.length;
  const apply = () =>
    change.mutate(
      { events, status },
      {
        onSuccess: (result) => {
          reportBulk(result, "updated");
          onDone(result.failed.map((f) => f.item.id));
          onClose();
        },
      },
    );
  return (
    <Modal
      title="Change Status"
      subtitle={`${n} ${n === 1 ? "event" : "events"} selected`}
      icon={ArrowLeftRight}
      width={540}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={apply} disabled={change.isPending}>
            {change.isPending ? "Applying..." : `Apply to ${n} ${n === 1 ? "Event" : "Events"}`}
          </ModalButton>
        </>
      }
    >
      <fieldset className="space-y-2.5">
        <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]">New status</legend>
        {choices.map((c) => (
          <label key={c.value} className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 cursor-pointer ${status === c.value ? "border-brand-accent bg-[#FFF1F2]" : "border-zinc-200"}`}>
            <input type="radio" name="event-status" checked={status === c.value} onChange={() => setStatus(c.value)} className="size-4 accent-brand-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-zinc-900">{c.label}</span>
              <span className="block text-xs text-[#6C6C6C]">{c.note}</span>
            </span>
            <span className={`rounded-full px-2 text-[11px] font-medium leading-5 ${c.tagCls}`}>● {c.tag}</span>
          </label>
        ))}
      </fieldset>
      <Field label="Note to organizers (optional)" hint={BACKEND_PENDING}>
        <TextArea rows={2} disabled title={BACKEND_PENDING} placeholder="Reason will be shared via email..." />
      </Field>
    </Modal>
  );
}

const CANCEL_REASONS = ["Venue / safety issue", "Organizer request", "Permit revoked", "Force majeure"];

export function CancelEventModal({ event, onClose, onDone }: { event: Named & { sold: number | null }; onClose: () => void; onDone?: () => void }) {
  const [reason, setReason] = useState(CANCEL_REASONS[0]!);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const cancelEvent = useCancelEvent();
  const cancel = () => {
    const full = details.trim() ? `${reason}: ${details.trim()}` : reason;
    const result = validate(reasonSchema, full);
    if (!result.ok) return setError(result.errors._ ?? "Check the reason");
    setError("");
    cancelEvent.mutate(
      { id: event.id, reason: result.data },
      {
        onSuccess: () => {
          toast.success(`${event.name} cancelled`, { description: "Refunds have been started for all paid orders." });
          onDone?.();
          onClose();
        },
        onError: (err) => setError(err instanceof Error ? err.message : "The event couldn't be cancelled"),
      },
    );
  };
  return (
    <Modal
      title={`Cancel “${event.name}”?`}
      subtitle="Every paid order will be refunded. This can't be undone."
      icon={AlertCircle}
      tone="red"
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Keep Event Live</ModalButton>
          <ModalButton variant="danger" onClick={cancel} disabled={cancelEvent.isPending}>
            {cancelEvent.isPending ? "Cancelling..." : "Authorize Cancellation"}
          </ModalButton>
        </>
      }
    >
      <p className="rounded-lg bg-[#FFF1F2] px-3.5 py-3 text-[13px] leading-5 text-[#BE123C]">
        Cancelling stops sales, cancels the event, and refunds <b className="font-semibold">all orders</b> to their original payment methods.
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <StatTile label="Tickets sold" value={count(event.sold)} />
        <StatTile label="Refund amount" value="All paid orders" />
      </div>
      <Field label="Cancellation reason" required>
        <SelectInput value={reason} onChange={(e) => setReason(e.target.value)} options={CANCEL_REASONS} />
      </Field>
      <Field label="More detail">
        <TextArea value={details} maxLength={400} onChange={(e) => setDetails(e.target.value)} placeholder="Added to the reason on record..." />
      </Field>
      {error && (
        <p role="alert" className="text-[13px] text-[#BA1A1A]">
          {error}
        </p>
      )}
    </Modal>
  );
}

export function ApprovePublishModal({ subtitle, pending, onConfirm, onClose }: { subtitle: string; pending: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal
      title="Approve & publish this event?"
      subtitle={subtitle}
      icon={Check}
      tone="green"
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="success" onClick={onConfirm} disabled={pending}>
            {pending ? "Publishing..." : "Approve & Publish"}
          </ModalButton>
        </>
      }
    >
      <p className="rounded-lg bg-emerald-50 px-3.5 py-3 text-[13px] font-medium leading-5 text-emerald-700">The event goes live on the marketplace immediately and opens for booking.</p>
    </Modal>
  );
}

export function RejectSubmissionModal({ subtitle, pending, onConfirm, onClose }: { subtitle: string; pending: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal
      title="Reject submission"
      subtitle={subtitle}
      icon={X}
      tone="red"
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="danger" onClick={onConfirm} disabled={pending}>
            {pending ? "Rejecting..." : "Reject Submission"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] leading-5 text-zinc-800">
        The event moves to <b className="font-semibold">{statusMeta(REJECT_STATUS).label}</b> and stays off the marketplace.
      </p>
      <BackendNotice>Rejection reasons aren&apos;t available yet, so the organizer won&apos;t get an explanation from here. Contact them directly.</BackendNotice>
    </Modal>
  );
}

/** Plain yes/no for deletes and other irreversible steps. */
export function ConfirmModal({
  title,
  subtitle,
  confirmLabel,
  pending,
  tone = "red",
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  confirmLabel: string;
  pending: boolean;
  tone?: "red" | "amber";
  onConfirm: () => void;
  onClose: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Modal
      title={title}
      subtitle={subtitle}
      icon={AlertCircle}
      tone={tone}
      width={480}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant={tone === "red" ? "danger" : "primary"} onClick={onConfirm} disabled={pending}>
            {pending ? "Working..." : confirmLabel}
          </ModalButton>
        </>
      }
    >
      {children}
    </Modal>
  );
}

"use client";

import React, { useState } from "react";
import { AlertCircle, ArrowLeftRight, Check, X } from "lucide-react";
import { BACKEND_PENDING } from "@/components/portal/ui/DataState";
import { Field, Modal, ModalButton, TextArea } from "@/components/portal/ui/Modal";
import { REJECT_STATUS, statusMeta } from "@/lib/portal/eventsAdapters";
import { reportBulk, useChangeEventStatus, type Named } from "@/lib/portal/eventsQueries";

interface StatusChoice {
  value: string;
  label: string;
  note: string;
  tag: string;
  tagCls: string;
}

// "cancelled" stays out of the admin list: the API doesn't say that status refunds orders the way the cancel route does.
const STATUSES: StatusChoice[] = [
  { value: "published", label: "Published", note: "Visible to buyers and open for booking", tag: "Live", tagCls: "bg-emerald-50 text-emerald-700" },
  { value: "draft", label: "Draft / Staging", note: "Hidden — organizer can keep editing", tag: "Draft", tagCls: "bg-zinc-100 text-zinc-600" },
  { value: "unpublished", label: "Unpublished", note: "Taken off the marketplace", tag: "Hold", tagCls: "bg-amber-50 text-amber-700" },
];
export function ChangeStatusModal({ events, onClose, onDone }: { events: Named[]; onClose: () => void; onDone: (failedIds: string[]) => void }) {
  const choices = STATUSES;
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

export function RejectSubmissionModal({ subtitle, pending, onConfirm, onClose }: { subtitle: string; pending: boolean; onConfirm: (reason: string) => void; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const ready = reason.trim().length >= 5;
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
          <ModalButton variant="danger" onClick={() => onConfirm(reason.trim())} disabled={pending || !ready}>
            {pending ? "Rejecting..." : "Reject Submission"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] leading-5 text-zinc-800">
        The event moves to <b className="font-semibold">{statusMeta(REJECT_STATUS).label}</b> and stays off the marketplace.
      </p>
      <Field label="Reason for the organizer">
        <TextArea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="Reason will be shared with the organizer..." />
      </Field>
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

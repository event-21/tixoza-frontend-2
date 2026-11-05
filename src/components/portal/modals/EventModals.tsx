"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, ArrowLeftRight, Check, RotateCcw, X } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput, StatTile, TextArea } from "@/components/portal/ui/Modal";
import type { CatalogEvent, CatalogStatus } from "@/data/organizerEvents";
import { portalActions } from "@/lib/portalStore";

const STATUS_CHOICES: { value: CatalogStatus; label: string; note: string; tag: string; tagCls: string }[] = [
  { value: "published", label: "Published", note: "Visible to buyers and open for booking", tag: "Live", tagCls: "bg-emerald-50 text-emerald-700" },
  { value: "draft", label: "Draft / Staging", note: "Hidden — organizer can keep editing", tag: "Draft", tagCls: "bg-zinc-100 text-zinc-600" },
  { value: "suspended", label: "Suspended", note: "Paused for policy review, bookings frozen", tag: "Hold", tagCls: "bg-amber-50 text-amber-700" },
];

export function ChangeStatusModal({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const [status, setStatus] = useState<CatalogStatus>("published");
  const [note, setNote] = useState("");
  const count = ids.length;
  const apply = () => {
    portalActions.setEventStatus(ids, status);
    toast.success(`${count} ${count === 1 ? "event" : "events"} updated`);
    onDone();
    onClose();
  };
  return (
    <Modal
      title="Change Status"
      subtitle={`${count} ${count === 1 ? "event" : "events"} selected`}
      icon={ArrowLeftRight}
      width={540}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={apply}>
            Apply to {count} {count === 1 ? "Event" : "Events"}
          </ModalButton>
        </>
      }
    >
      <fieldset className="space-y-2.5">
        <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]">New status</legend>
        {STATUS_CHOICES.map((c) => (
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
      <Field label="Note to organizers (optional)">
        <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason will be shared via email..." />
      </Field>
    </Modal>
  );
}

const rupeeCompact = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : `₹${(n / 1e5).toFixed(1)} L`);
const AVERAGE_TICKET = 1170;

export function CancelEventModal({ event, onClose }: { event: CatalogEvent; onClose: () => void }) {
  const [reason, setReason] = useState("Venue / safety issue");
  const [message, setMessage] = useState("");
  const cancel = () => {
    portalActions.setEventStatus([event.id], "cancelled");
    toast.success(`${event.name} cancelled`, { description: "Sample only. No refunds or messages are sent." });
    onClose();
  };
  return (
    <Modal
      title={`Cancel “${event.name}”?`}
      subtitle="All ticket holders will be refunded automatically."
      icon={AlertCircle}
      tone="red"
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Keep Event Live</ModalButton>
          <ModalButton variant="danger" onClick={cancel}>
            Authorize Cancellation
          </ModalButton>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-2.5">
        <StatTile label="Tickets sold" value={event.sold.toLocaleString("en-US")} />
        <StatTile label="Refund amount" value={rupeeCompact(event.sold * AVERAGE_TICKET)} />
        <StatTile label="Attendees notified" value={Math.round(event.sold * 0.7).toLocaleString("en-US")} />
      </div>
      <Field label="Cancellation reason" required>
        <SelectInput value={reason} onChange={(e) => setReason(e.target.value)} options={["Venue / safety issue", "Organizer request", "Permit revoked", "Force majeure"]} />
      </Field>
      <Field label="Message to attendees">
        <TextArea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="We regret to inform you..." />
      </Field>
    </Modal>
  );
}

const APPROVAL_CHECKS = ["Organizer KYC verified", "Venue permit & fire NOC uploaded", "Ticket tiers & pricing reviewed", "Poster & listing content approved"];

export function ApprovePublishModal({ subtitle, onConfirm, onClose }: { subtitle: string; onConfirm: () => void; onClose: () => void }) {
  const [publish, setPublish] = useState("Immediately");
  const [placement, setPlacement] = useState("None");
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
          <ModalButton
            variant="success"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Approve &amp; Publish
          </ModalButton>
        </>
      }
    >
      <ul className="space-y-1.5 rounded-lg bg-emerald-50 px-3.5 py-3 text-[13px] font-medium text-emerald-700">
        {APPROVAL_CHECKS.map((c) => (
          <li key={c} className="flex items-center gap-2">
            <Check className="size-3.5" /> {c}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Publish">
          <SelectInput value={publish} onChange={(e) => setPublish(e.target.value)} options={["Immediately", "Schedule"]} />
        </Field>
        <Field label="Featured placement">
          <SelectInput value={placement} onChange={(e) => setPlacement(e.target.value)} options={["None", "Homepage hero", "City spotlight"]} />
        </Field>
      </div>
    </Modal>
  );
}

export function RejectSubmissionModal({ subtitle, onConfirm, onClose }: { subtitle: string; onConfirm: () => void; onClose: () => void }) {
  const [reason, setReason] = useState("Policy / statutory violation");
  const [explanation, setExplanation] = useState("");
  const [resubmit, setResubmit] = useState(false);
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
          <ModalButton
            variant="danger"
            disabled={!explanation.trim()}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Reject Submission
          </ModalButton>
        </>
      }
    >
      <Field label="Rejection reason" required>
        <SelectInput value={reason} onChange={(e) => setReason(e.target.value)} options={["Policy / statutory violation", "Missing documents", "Unverified organizer", "Prohibited content"]} />
      </Field>
      <Field label="Explanation for organizer" required hint="Shown to organizer in dashboard and email.">
        <TextArea rows={4} value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Explain what is not compliant..." />
      </Field>
      <label className="flex items-center gap-2 text-[13px] text-zinc-800">
        <input type="checkbox" checked={resubmit} onChange={(e) => setResubmit(e.target.checked)} className="size-4 accent-brand-accent" />
        Allow organizer to resubmit
      </label>
    </Modal>
  );
}

const FIX_ITEMS = ["Fire NOC document expired", "Poster contains unverified sponsor logo", "Refund policy text missing"];

export function RequestChangesModal({ defaultMessage = "", onConfirm, onClose }: { defaultMessage?: string; onConfirm: (note: string) => void; onClose: () => void }) {
  const [items, setItems] = useState<string[]>(FIX_ITEMS.slice(0, 2));
  const [message, setMessage] = useState(defaultMessage);
  const [deadline, setDeadline] = useState("48 hours");
  const toggle = (item: string) => setItems((list) => (list.includes(item) ? list.filter((i) => i !== item) : [...list, item]));
  return (
    <Modal
      title="Request changes from organizer"
      subtitle={`Organizer gets ${deadline.replace(" hours", "h").replace(" hour", "h")} to respond before SLA escalates.`}
      icon={RotateCcw}
      tone="amber"
      width={560}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton
            variant="primary"
            disabled={!items.length && !message.trim()}
            onClick={() => {
              onConfirm(items[0] ?? "Changes requested");
              onClose();
            }}
          >
            Send Revision Request
          </ModalButton>
        </>
      }
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]">Items to fix</legend>
        {FIX_ITEMS.map((item) => (
          <label key={item} className="flex items-center gap-2.5 rounded-md border border-zinc-200 px-3 py-2 text-[13px] text-zinc-800 cursor-pointer">
            <input type="checkbox" checked={items.includes(item)} onChange={() => toggle(item)} className="size-4 accent-brand-accent" />
            {item}
          </label>
        ))}
      </fieldset>
      <Field label="Message">
        <TextArea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Please upload a valid Fire NOC and..." />
      </Field>
      <Field label="Response deadline">
        <SelectInput value={deadline} onChange={(e) => setDeadline(e.target.value)} options={["24 hours", "48 hours", "72 hours"]} />
      </Field>
    </Modal>
  );
}

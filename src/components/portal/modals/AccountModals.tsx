"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, CirclePause, Plus } from "lucide-react";
import { Field, Modal, ModalButton, SelectInput, TextArea, TextInput } from "@/components/portal/ui/Modal";
import type { PortalUser } from "@/data/organizerUsers";
import { ORGANIZER_DIRECTORY } from "@/lib/organizer";
import { portalActions } from "@/lib/portalStore";

const SUSPEND_REASONS = ["Suspicious booking activity", "Chargeback review", "Bot ticketing activity", "Policy violation"];

export function SuspendUserModal({ user, onClose }: { user: PortalUser; onClose: () => void }) {
  const [reason, setReason] = useState(SUSPEND_REASONS[0]!);
  const [note, setNote] = useState("");
  const [duration, setDuration] = useState("7 days");
  const [notify, setNotify] = useState("Email + SMS");
  const suspend = () => {
    portalActions.suspendUser(user.id, reason);
    toast.success(`${user.name} suspended`);
    onClose();
  };
  return (
    <Modal
      title={`Suspend ${user.name}?`}
      subtitle={`USR-${user.id} • ${user.email}`}
      icon={CirclePause}
      tone="amber"
      width={500}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="danger" onClick={suspend}>
            Suspend User
          </ModalButton>
        </>
      }
    >
      <Field label="Reason for suspension" required>
        <SelectInput value={reason} onChange={(e) => setReason(e.target.value)} options={SUSPEND_REASONS} />
      </Field>
      <Field label="Internal note">
        <TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add context for the safety team..." />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Duration">
          <SelectInput value={duration} onChange={(e) => setDuration(e.target.value)} options={["7 days", "30 days", "90 days", "Permanent"]} />
        </Field>
        <Field label="Notify user">
          <SelectInput value={notify} onChange={(e) => setNotify(e.target.value)} options={["Email + SMS", "Email only", "SMS only", "Don't notify"]} />
        </Field>
      </div>
      <p className="text-[13px] text-[#6C6C6C]">User will be logged out and cannot book tickets. Existing tickets remain valid.</p>
    </Modal>
  );
}

export function ReactivateModal({
  subtitle,
  suspendedOn,
  reason,
  onConfirm,
  onClose,
}: {
  subtitle: string;
  suspendedOn: string;
  reason: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      title="Reactivate this account?"
      subtitle={subtitle}
      icon={Check}
      tone="green"
      width={460}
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
            Reactivate
          </ModalButton>
        </>
      }
    >
      <dl className="space-y-2 rounded-lg bg-zinc-100 px-3.5 py-3 text-[13px]">
        {[
          ["Suspended on", suspendedOn],
          ["Reason", reason],
          ["Status after", "Active"],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-[#6C6C6C]">{label}</dt>
            <dd className="text-right font-semibold text-zinc-900">{value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

const STEPS = ["Basic Info", "KYC Documents", "Payout Setup"];

export function OnboardOrganizerModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", type: "Company / LLP", contact: "", phone: "", email: "", city: "Ahmedabad", gstin: "", welcome: true });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const valid = form.name.trim() && form.contact.trim() && form.phone.trim() && /^\S+@\S+\.\S+$/.test(form.email);

  const submit = () => {
    if (!valid) return toast("Fill the required fields with a valid email");
    const id = portalActions.addOrganizer({ name: form.name.trim(), email: form.email.trim() });
    toast.success(`${form.name.trim()} added`, { description: "Continue with KYC. No email is sent until the admin APIs are connected." });
    onClose();
    router.push(`${ORGANIZER_DIRECTORY}/${id}`);
  };

  return (
    <Modal
      title="Onboard New Organizer"
      subtitle="Invite an organizer and start KYC verification."
      icon={Plus}
      width={640}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" onClick={submit}>
            Continue to KYC →
          </ModalButton>
        </>
      }
    >
      <ol className="flex flex-wrap items-center gap-2 text-xs text-[#6C6C6C]">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex items-center gap-1.5 ${i === 0 ? "font-semibold text-zinc-900" : ""}`}>
            <span className={`grid size-5 place-items-center rounded-full text-[11px] ${i === 0 ? "bg-brand-accent text-white" : "bg-zinc-100"}`}>{i + 1}</span>
            {s}
            {i < STEPS.length - 1 && <span className="ml-1 text-zinc-300">—</span>}
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Organization Name" required>
          <TextInput value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Sunburn Festival India" />
        </Field>
        <Field label="Organizer Type">
          <SelectInput value={form.type} onChange={(e) => set("type", e.target.value)} options={["Company / LLP", "Partnership", "Proprietorship", "Trust / NGO"]} />
        </Field>
        <Field label="Contact Person" required>
          <TextInput value={form.contact} onChange={(e) => set("contact", e.target.value)} placeholder="Full name" />
        </Field>
        <Field label="Phone Number" required>
          <TextInput value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98xxx xxxxx" />
        </Field>
        <Field label="Business Email" required hint="Login invite & KYC link will be sent here." className="sm:col-span-2">
          <TextInput type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="ops@organization.in" />
        </Field>
        <Field label="City">
          <SelectInput value={form.city} onChange={(e) => set("city", e.target.value)} options={["Ahmedabad", "Mumbai", "Delhi", "Bengaluru", "Vadodara"]} />
        </Field>
        <Field label="GSTIN (optional)">
          <TextInput value={form.gstin} onChange={(e) => set("gstin", e.target.value)} placeholder="24ABCDE1234F1Z5" />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-[13px] text-zinc-800">
        <input type="checkbox" checked={form.welcome} onChange={(e) => set("welcome", e.target.checked)} className="size-4 accent-brand-accent" />
        Send welcome email with onboarding checklist
      </label>
    </Modal>
  );
}

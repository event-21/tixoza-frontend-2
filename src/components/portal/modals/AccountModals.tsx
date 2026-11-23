"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Check, CirclePause, FileText, Globe, KeyRound, ShieldCheck, X } from "lucide-react";
import { Field, Modal, ModalButton, TextArea, TextInput } from "@/components/portal/ui/Modal";
import { displayId, organizerName, type Person } from "@/lib/portal/peopleAdapters";
import { usePublishOrganizer, useRejectKyc, useRequestDocuments, useSendPasswordReset, useUpdateAdminUser } from "@/lib/portal/peopleQueries";

const errorText = (err: unknown) => (err instanceof Error ? err.message : "That didn't work. Please try again.");

export function SuspendUserModal({ user, onClose }: { user: Person; onClose: () => void }) {
  const update = useUpdateAdminUser();
  const suspend = () =>
    update.mutate(
      { id: user.id, patch: { is_active: false } },
      {
        onSuccess: () => {
          toast.success(`${user.name} suspended`);
          onClose();
        },
        onError: (err) => toast.error(errorText(err)),
      },
    );
  return (
    <Modal
      title={`Suspend ${user.name}?`}
      subtitle={`${displayId("USR", user.id)} • ${user.email}`}
      icon={CirclePause}
      tone="amber"
      width={500}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="danger" disabled={update.isPending} onClick={suspend}>
            {update.isPending ? "Suspending..." : "Suspend User"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] text-[#6C6C6C]">The account is set to inactive until an admin reactivates it.</p>
    </Modal>
  );
}

export function ReactivateModal({ user, onClose }: { user: Person; onClose: () => void }) {
  const update = useUpdateAdminUser();
  const reactivate = () =>
    update.mutate(
      { id: user.id, patch: { is_active: true } },
      {
        onSuccess: () => {
          toast.success(`${user.name} reactivated`);
          onClose();
        },
        onError: (err) => toast.error(errorText(err)),
      },
    );
  return (
    <Modal
      title="Reactivate this account?"
      subtitle={`${user.name} • ${displayId("USR", user.id)}`}
      icon={Check}
      tone="green"
      width={460}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="success" disabled={update.isPending} onClick={reactivate}>
            {update.isPending ? "Reactivating..." : "Reactivate"}
          </ModalButton>
        </>
      }
    >
      <dl className="space-y-2 rounded-lg bg-zinc-100 px-3.5 py-3 text-[13px]">
        <div className="flex justify-between gap-4">
          <dt className="text-[#6C6C6C]">Status after</dt>
          <dd className="text-right font-semibold text-zinc-900">Active</dd>
        </div>
      </dl>
    </Modal>
  );
}

export function PasswordResetModal({ user, onClose }: { user: Person; onClose: () => void }) {
  const reset = useSendPasswordReset();
  const send = () =>
    reset.mutate(user.email, {
      onSuccess: () => {
        toast.success(`Password reset link sent to ${user.email}`);
        onClose();
      },
      onError: (err) => toast.error(errorText(err)),
    });
  return (
    <Modal
      title="Send a password reset link?"
      subtitle={`${user.name} • ${user.email}`}
      icon={KeyRound}
      width={460}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" disabled={reset.isPending} onClick={send}>
            {reset.isPending ? "Sending..." : "Send Link"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] text-[#6C6C6C]">The user gets an email with a link to choose a new password. Their current password keeps working until they do.</p>
    </Modal>
  );
}

export function VerifyOrganizerModal({ organizer, onClose }: { organizer: Person; onClose: () => void }) {
  const update = useUpdateAdminUser();
  const name = organizerName(organizer);
  const docs = organizer.docs;
  const approve = () =>
    update.mutate(
      {
        id: organizer.id,
        patch: { organizer_profile: { is_verified: true }, verification_docs: docs.map((d) => ({ id: d.id, reviewed: true })) },
      },
      {
        onSuccess: () => {
          toast.success(`KYC approved for ${name}`);
          onClose();
        },
        onError: (err) => toast.error(errorText(err)),
      },
    );
  return (
    <Modal
      title="Approve KYC?"
      subtitle={`${name} • ${organizer.email}`}
      icon={ShieldCheck}
      tone="green"
      width={460}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="success" disabled={update.isPending} onClick={approve}>
            {update.isPending ? "Approving..." : "Approve KYC"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] text-[#6C6C6C]">
        {docs.length
          ? `The organizer is marked verified and ${docs.length === 1 ? "1 document is" : `${docs.length} documents are`} marked reviewed. Reviewed documents can't be deleted.`
          : "This organizer has no documents on file. They will be marked verified anyway."}
      </p>
    </Modal>
  );
}

export function PublishOrganizerModal({ organizer, onClose }: { organizer: Person; onClose: () => void }) {
  const update = usePublishOrganizer();
  const name = organizerName(organizer);
  const publish = !organizer.organizer?.published;
  const confirm = () =>
    update.mutate(
      { organizer_id: organizer.organizer!.profileId, publish },
      {
        onSuccess: () => {
          toast.success(`${name} ${publish ? "published" : "unpublished"}`);
          onClose();
        },
        onError: (err) => toast.error(errorText(err)),
      },
    );
  return (
    <Modal
      title={publish ? "Publish this organizer?" : "Unpublish this organizer?"}
      subtitle={`${name} • ${organizer.email}`}
      icon={Globe}
      tone={publish ? "green" : "amber"}
      width={460}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant={publish ? "success" : "danger"} disabled={update.isPending} onClick={confirm}>
            {update.isPending ? "Saving..." : publish ? "Publish" : "Unpublish"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] text-[#6C6C6C]">{publish ? "Their public organizer page becomes visible on the website." : "Their public organizer page is hidden from the website."}</p>
    </Modal>
  );
}

export function RejectKycModal({ organizer, onClose }: { organizer: Person; onClose: () => void }) {
  const reject = useRejectKyc();
  const name = organizerName(organizer);
  const [reason, setReason] = useState("");
  const confirm = () =>
    reject.mutate(
      { organizerId: organizer.organizer!.profileId, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(`KYC rejected for ${name}`);
          onClose();
        },
        onError: (err) => toast.error(errorText(err)),
      },
    );
  return (
    <Modal
      title="Reject KYC?"
      subtitle={`${name} • ${organizer.email}`}
      icon={X}
      tone="red"
      width={480}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="danger" disabled={reject.isPending || reason.trim().length < 5} onClick={confirm}>
            {reject.isPending ? "Rejecting..." : "Reject KYC"}
          </ModalButton>
        </>
      }
    >
      <Field label="Reason for the organizer" required>
        <TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="e.g. PAN card is blurred" />
      </Field>
    </Modal>
  );
}

export function RequestDocumentsModal({ organizer, onClose }: { organizer: Person; onClose: () => void }) {
  const request = useRequestDocuments();
  const name = organizerName(organizer);
  const [documents, setDocuments] = useState("");
  const [message, setMessage] = useState("");
  const list = documents
    .split(",")
    .map((d) => d.trim())
    .filter(Boolean);
  const confirm = () =>
    request.mutate(
      { organizerId: organizer.organizer!.profileId, documents: list, message: message.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Document request sent to ${name}`);
          onClose();
        },
        onError: (err) => toast.error(errorText(err)),
      },
    );
  return (
    <Modal
      title="Request documents"
      subtitle={`${name} • ${organizer.email}`}
      icon={FileText}
      width={500}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" disabled={request.isPending || !list.length} onClick={confirm}>
            {request.isPending ? "Sending..." : "Send Request"}
          </ModalButton>
        </>
      }
    >
      <Field label="Documents" required hint="Separate with commas">
        <TextInput value={documents} onChange={(e) => setDocuments(e.target.value)} maxLength={500} placeholder="PAN Card, GST certificate" />
      </Field>
      <Field label="Message (optional)">
        <TextArea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder="Please upload a clear copy of each." />
      </Field>
    </Modal>
  );
}

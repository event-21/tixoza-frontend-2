"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Field, Modal, ModalButton, TextArea, TextInput, type ModalTone } from "@/components/portal/ui/Modal";
import { reasonSchema, validate } from "@/lib/validation";

interface ConfirmActionModalProps {
  title: string;
  subtitle: string;
  confirmLabel: string;
  tone?: ModalTone;
  danger?: boolean;
  pending: boolean;
  /** Asks for a required reason, e.g. a rejection. */
  reasonLabel?: string;
  /** Asks for an optional reference, e.g. the payout id. */
  noteLabel?: string;
  children?: React.ReactNode;
  /** Stays open if this rejects, so nothing typed is lost. */
  onConfirm: (text: string) => Promise<unknown>;
  onClose: () => void;
}

/** The confirm step for payout, refund and fee-rule actions. */
export function ConfirmActionModal({ title, subtitle, confirmLabel, tone = "red", danger, pending, reasonLabel, noteLabel, children, onConfirm, onClose }: ConfirmActionModalProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    let value = text.trim();
    if (reasonLabel) {
      const checked = validate(reasonSchema, text);
      if (!checked.ok) return setError(checked.errors._ ?? "Check the reason");
      value = checked.data;
    }
    setError("");
    try {
      await onConfirm(value);
      onClose();
    } catch {
      // The caller has shown the error.
    }
  };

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
          <ModalButton onClick={onClose} disabled={pending}>
            Cancel
          </ModalButton>
          <ModalButton variant={danger ? "danger" : "primary"} onClick={submit} disabled={pending}>
            {pending ? "Working…" : confirmLabel}
          </ModalButton>
        </>
      }
    >
      {children}
      {reasonLabel && (
        <Field label={reasonLabel} required>
          <TextArea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} />
        </Field>
      )}
      {noteLabel && (
        <Field label={noteLabel}>
          <TextInput value={text} onChange={(e) => setText(e.target.value)} maxLength={100} />
        </Field>
      )}
      {error && (
        <p role="alert" className="text-xs font-medium text-hex-ba1a1a">
          {error}
        </p>
      )}
    </Modal>
  );
}

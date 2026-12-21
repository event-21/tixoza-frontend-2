"use client";

// Shared frame for the event's destructive and money dialogs (26–30): tinted icon, body, inline error, "Cancel" and a
// filled action (red, or amber for refunds).
import React from "react";
import { Button } from "@/components/organizer-flow/ui/kit";
import { Modal } from "@/components/organizer-flow/ui/modal";
import { Field, Textarea } from "@/components/organizer-flow/ui/form";

export function ActionDialog({
  title,
  icon,
  tone,
  action,
  actionTone = "danger",
  onConfirm,
  onClose,
  busy,
  disabled,
  disabledReason,
  error,
  children,
}: {
  title: React.ReactNode;
  icon: React.ElementType;
  tone: "red" | "amber";
  action: string;
  actionTone?: "danger" | "amber";
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** Tooltip on the disabled action */
  disabledReason?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <Modal
      title={title}
      icon={icon}
      tone={tone}
      width={460}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <span title={disabled ? disabledReason : undefined} className="inline-flex">
            <Button variant={actionTone} onClick={onConfirm} loading={busy} disabled={disabled}>
              {action}
            </Button>
          </span>
        </>
      }
    >
      <div className="space-y-4">
        {children}
        {error && (
          <p role="alert" className="rounded-lg bg-hex-fef2f2 px-3.5 py-2.5 text-[13px] font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

/** The API needs a reason (5–500 characters) for refunds and cancellations; the design has no field for it. */
export function ReasonField({ id, value, onChange, error, placeholder }: { id: string; value: string; onChange: (v: string) => void; error?: string; placeholder: string }) {
  return (
    <Field label="Reason" required htmlFor={id} error={error} hint="Required by TixOza for refunds and cancellations.">
      <Textarea id={id} rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={500} invalid={!!error} />
    </Field>
  );
}

export const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

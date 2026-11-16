"use client";

// Modal 24 "Create New Scanner".
import React, { useState } from "react";
import { toast } from "sonner";
import { QrCode } from "lucide-react";
import { Button } from "@/components/organizer-flow/ui/kit";
import { Modal } from "@/components/organizer-flow/ui/modal";
import { Field, Input } from "@/components/organizer-flow/ui/form";
import { apiFieldErrors } from "@/lib/api/client";
import type { ScannerAccount } from "@/lib/api/organizers";
import { useCreateScanner } from "@/lib/organizer-flow/event";
import { scannerSchema, validate } from "@/lib/validation";

export function ScannerModal({
  eventId,
  existing,
  onClose,
  onCreated,
}: {
  eventId: string;
  /** Names already used on this event: a duplicate is refused here (the API doesn't refuse it yet). */
  existing: string[];
  onClose: () => void;
  onCreated?: (scanner: ScannerAccount) => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const create = useCreateScanner(eventId);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (create.isPending) return;
    const result = validate(scannerSchema, { name });
    if (!result.ok) return setError(result.errors.name ?? "Enter a scanner name");
    const key = result.data.name.toLowerCase();
    if (existing.some((n) => n.trim().toLowerCase() === key)) return setError(`This event already has a scanner called “${result.data.name}”`);
    setError("");
    create.mutate(result.data.name, {
      onSuccess: (scanner) => {
        toast.success(`Scanner “${result.data.name}” created`);
        onCreated?.(scanner);
        onClose();
      },
      onError: (err) => setError(apiFieldErrors(err).name ?? (err instanceof Error ? err.message : "The scanner couldn't be created.")),
    });
  };

  return (
    <Modal
      title="Create New Scanner"
      subtitle="Gate staff will use this to scan tickets"
      icon={QrCode}
      width={480}
      onClose={onClose}
      busy={create.isPending}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button type="submit" form="scanner-form" variant="solid" loading={create.isPending}>
            Create Scanner
          </Button>
        </>
      }
    >
      <form id="scanner-form" onSubmit={submit} noValidate>
        <Field label="Scanner Name" required htmlFor="scanner-name" error={error}>
          <Input
            id="scanner-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="e.g. Main Gate"
            maxLength={80}
            invalid={!!error}
          />
        </Field>
      </form>
    </Modal>
  );
}

"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, ScanLine } from "lucide-react";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { DataState } from "@/components/portal/ui/DataState";
import { OUTLINE, Panel } from "@/components/portal/ui/DetailKit";
import { Field, Modal, ModalButton, TextInput } from "@/components/portal/ui/Modal";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { apiFieldErrors } from "@/lib/api/client";
import { createScanner, deleteScanner, getScannerAccount, type ScannerAccount } from "@/lib/api/organizers";
import { formatDateTime } from "@/lib/portal/eventsAdapters";
import { toastError, useEventWrite, useScanners } from "@/lib/portal/eventsQueries";
import { scannerSchema, validate } from "@/lib/validation";

function AccessCode({ code }: { code: string }) {
  const copy = () =>
    navigator.clipboard.writeText(code).then(
      () => toast.success("Access code copied"),
      () => toast.error("Couldn't copy. Select the code and copy it by hand."),
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FFF1F2] px-4 py-3">
      <code className="break-all font-['Roboto_Mono',monospace] text-base font-semibold text-zinc-900">{code}</code>
      <button type="button" onClick={copy} className={`${OUTLINE} h-9`}>
        <Copy className="size-4" /> Copy
      </button>
    </div>
  );
}

function ScannerDetails({ eventId, id, onClose }: { eventId: string; id: string; onClose: () => void }) {
  const scanner = useQuery({ queryKey: ["portal", "events", "scanner", eventId, id], queryFn: () => getScannerAccount(eventId, id), gcTime: 0 });
  const s = scanner.data;
  return (
    <Modal title={s?.name ?? "Scanner"} subtitle="Gate scanner account" icon={ScanLine} width={480} onClose={onClose} footer={<ModalButton onClick={onClose}>Close</ModalButton>}>
      <DataState query={scanner}>
        {s && (
          <div className="space-y-3 text-[13px] text-zinc-800">
            {s.access_code && <AccessCode code={s.access_code} />}
            <p>Status: {s.is_active === false ? "Inactive" : "Active"}</p>
            <p>Created: {formatDateTime(s.created_at ?? "")}</p>
            <p>Last login: {formatDateTime(s.last_login ?? "")}</p>
          </div>
        )}
      </DataState>
    </Modal>
  );
}

export function ScannersTab({ eventId }: { eventId: string }) {
  const scanners = useScanners(eventId);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [created, setCreated] = useState<ScannerAccount | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ScannerAccount | null>(null);
  const create = useEventWrite((input: { name: string }) => createScanner(eventId, input));
  const remove = useEventWrite((id: string) => deleteScanner(eventId, id));
  const rows = scanners.data ?? [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validate(scannerSchema, { name });
    if (!result.ok) return setError(result.errors.name ?? "Enter a name");
    const key = result.data.name.toLowerCase();
    if (rows.some((s) => s.name.trim().toLowerCase() === key)) return setError(`This event already has a scanner called “${result.data.name}”`);
    setError("");
    create.mutate(result.data, {
      onSuccess: (scanner) => {
        setCreated(scanner);
        setName("");
      },
      onError: (err) => {
        const field = apiFieldErrors(err).name;
        if (field) setError(field);
        else toastError(err);
      },
    });
  };

  return (
    <div className="space-y-4">
      <Panel title="Add a gate scanner">
        <form onSubmit={submit} className="flex flex-wrap items-start gap-3 p-5">
          <Field label="Scanner name" className="min-w-0 flex-1 basis-60">
            <TextInput
              value={name}
              aria-invalid={!!error}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              placeholder="e.g. Gate B"
            />
            {error && (
              <span role="alert" className="mt-1 block text-[11px] font-medium text-[#BA1A1A]">
                {error}
              </span>
            )}
          </Field>
          <button type="submit" disabled={create.isPending} className="mt-[26px] h-10 rounded-md bg-brand-accent px-4 text-sm font-medium text-white hover:bg-[#b23546] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer">
            {create.isPending ? "Creating..." : "Create Scanner"}
          </button>
        </form>
        {created?.access_code && (
          <div className="space-y-2 border-t border-zinc-100 p-5" role="status">
            <p className="text-[13px] font-medium text-zinc-900">Access code for {created.name}. Share it with the gate staff.</p>
            <AccessCode code={created.access_code} />
          </div>
        )}
      </Panel>

      <Panel title="Scanners">
        <DataState query={scanners} empty={!rows.length} emptyLabel="No scanners yet">
          <ul>
            {rows.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 border-t border-zinc-100 px-5 py-3 first:border-t-0">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-zinc-900">{s.name}</div>
                  <div className="text-xs text-[#6C6C6C]">
                    {s.is_active === false ? "Inactive" : "Active"} • Last login {formatDateTime(s.last_login ?? "")}
                  </div>
                </div>
                <RowMenu
                  label={`More actions for ${s.name}`}
                  className="size-6"
                  items={[
                    { label: "View details", onSelect: () => setViewing(s.id) },
                    { label: "Delete", danger: true, onSelect: () => setDeleting(s) },
                  ]}
                />
              </li>
            ))}
          </ul>
        </DataState>
      </Panel>

      {viewing && <ScannerDetails eventId={eventId} id={viewing} onClose={() => setViewing(null)} />}
      {deleting && (
        <ConfirmModal
          title={`Delete “${deleting.name}”?`}
          subtitle="Its access code will stop working."
          confirmLabel="Delete Scanner"
          pending={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => {
                toast.success(`${deleting.name} deleted`);
                if (created?.id === deleting.id) setCreated(null);
                setDeleting(null);
              },
              onError: (err) => toastError(err),
            })
          }
        />
      )}
    </div>
  );
}

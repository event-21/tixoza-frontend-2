"use client";

import React, { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { DataState } from "@/components/portal/ui/DataState";
import { OUTLINE, Panel } from "@/components/portal/ui/DetailKit";
import { removeInvitation, uploadInvitations } from "@/lib/api/organizers";
import { toInvitationRow, uploadSummary, type InvitationRow } from "@/lib/portal/eventsAdapters";
import { toastError, useEventWrite, useInvitations } from "@/lib/portal/eventsQueries";

export function GuestListTab({ eventId }: { eventId: string }) {
  const invitations = useInvitations(eventId);
  const input = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState<InvitationRow | null>(null);
  const upload = useEventWrite((file: File) => uploadInvitations(eventId, file));
  const remove = useEventWrite((identity: string) => removeInvitation(eventId, identity));
  const rows = (invitations.data ?? []).map(toInvitationRow);

  return (
    <Panel
      title="Guest List"
      action={
        <button type="button" disabled={upload.isPending} onClick={() => input.current?.click()} className={`${OUTLINE} h-9 disabled:cursor-not-allowed disabled:opacity-50`}>
          <Upload className="size-4" /> {upload.isPending ? "Uploading..." : "Upload CSV"}
        </button>
      }
    >
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        aria-label="Upload guest list CSV"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          upload.mutate(file, {
            onSuccess: (result) => toast.success("Guest list uploaded", { description: uploadSummary(result) || undefined }),
            onError: (err) => toastError(err),
          });
        }}
      />
      <DataState query={invitations} empty={!rows.length} emptyLabel="No guests yet. Upload a CSV to invite people.">
        <ul>
          {rows.map((guest) => (
            <li key={guest.key} className="flex items-center justify-between gap-3 border-t border-zinc-100 px-5 py-3 first:border-t-0">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-zinc-900">{guest.name || guest.identity || "—"}</div>
                <div className="truncate text-xs text-[#6C6C6C]">{[guest.name && guest.identity, guest.status].filter(Boolean).join(" • ")}</div>
              </div>
              <button type="button" disabled={!guest.identity} onClick={() => setRemoving(guest)} className="shrink-0 text-xs font-semibold text-[#BA1A1A] hover:underline disabled:text-zinc-300 cursor-pointer disabled:cursor-not-allowed">
                Remove
              </button>
            </li>
          ))}
        </ul>
      </DataState>

      {removing && (
        <ConfirmModal
          title={`Remove ${removing.identity}?`}
          subtitle="They'll be taken off this event's guest list."
          confirmLabel="Remove Guest"
          pending={remove.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() =>
            remove.mutate(removing.identity, {
              onSuccess: () => {
                toast.success("Guest removed");
                setRemoving(null);
              },
              onError: (err) => toastError(err),
            })
          }
        />
      )}
    </Panel>
  );
}

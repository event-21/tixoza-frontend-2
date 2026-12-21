"use client";

// Event Detail → Scanner (design 08): gate-staff logins. Add (modal 24), show the login code as a QR, copy it, delete.
import React, { useState } from "react";
import QRCode from "react-qr-code";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowUpRight, Copy, Info, Link2, Loader2, Plus, QrCode, Trash2 } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, ErrorState, IconButton, Skeleton } from "@/components/organizer-flow/ui/kit";
import { ConfirmDialog, Modal } from "@/components/organizer-flow/ui/modal";
import { DataTable, type Column } from "@/components/organizer-flow/ui/table";
import { formatDate } from "@/components/organizer-flow/ui/format";
import { ScannerModal } from "@/components/organizer-flow/modals/ScannerModal";
import { getScannerAccount, type ScannerAccount } from "@/lib/api/organizers";
import { ORG_KEYS } from "@/lib/organizer-flow/keys";
import { useDeleteScanner, useEventScanners, useScannerCode } from "@/lib/organizer-flow/event";

const writeClipboard = (text: string) =>
  navigator.clipboard.writeText(text).then(
    () => toast.success("Login code copied"),
    () => toast.error("Couldn't copy. Select the code and copy it by hand."),
  );

export function ScannerTab({ eventId }: { eventId: string }) {
  const scanners = useEventScanners(eventId);
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [showing, setShowing] = useState<ScannerAccount | null>(null);
  const [deleting, setDeleting] = useState<ScannerAccount | null>(null);
  const [copying, setCopying] = useState<string | null>(null);

  const copy = async (s: ScannerAccount) => {
    if (s.access_code) return writeClipboard(s.access_code);
    setCopying(s.id);
    try {
      const full = await qc.fetchQuery({ queryKey: [...ORG_KEYS.eventScanners(eventId), s.id], queryFn: () => getScannerAccount(eventId, s.id) });
      if (full.access_code) await writeClipboard(full.access_code);
      else toast.error("This scanner has no login code.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "The login code couldn't be loaded.");
    } finally {
      setCopying(null);
    }
  };

  const columns: Column<ScannerAccount>[] = [
    {
      key: "name",
      header: "Scanner Name",
      className: "w-[300px]",
      cell: (s) => (
        <span className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
            <QrCode className="size-4" aria-hidden="true" />
          </span>
          <span className="font-semibold">{s.name}</span>
        </span>
      ),
    },
    {
      key: "code",
      header: "Login Code / QR",
      className: "w-[380px]",
      cell: (s) => (
        <span className="flex items-center gap-2">
          {s.access_code ? <code className="rounded-md bg-hex-f4f4f5 px-2.5 py-1 font-['Roboto',sans-serif] text-[13px] font-semibold text-ink">{s.access_code}</code> : <span className="text-body">Hidden</span>}
          <IconButton label={`Copy login code for ${s.name}`} onClick={() => copy(s)} disabled={copying === s.id} className="size-7 rounded-md">
            {copying === s.id ? <Loader2 className="size-3.5 animate-spin" /> : <Link2 className="size-3.5" />}
          </IconButton>
        </span>
      ),
    },
    { key: "created", header: "Created", className: "w-[260px]", cell: (s) => <span className="text-body">{formatDate(s.created_at)}</span> },
    {
      key: "actions",
      header: "Actions",
      cell: (s) => (
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowing(s)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-blush px-3 text-[13px] font-semibold text-brand-accent transition-colors hover:bg-blush-strong"
          >
            <QrCode className="size-3.5" aria-hidden="true" />
            Show QR
          </button>
          <IconButton label={`Delete ${s.name}`} tone="red" onClick={() => setDeleting(s)}>
            <Trash2 className="size-4" />
          </IconButton>
        </span>
      ),
    },
  ];

  // Only rendered after the event loads in the browser, so `window` is there.
  const scanUrl = `${typeof window === "undefined" ? "" : window.location.origin}/scan`;

  return (
    <Card className="p-4 sm:p-6">
      <CardHeader
        title="Scanners"
        subtitle="Create scanner logins for gate staff to check in attendees via QR"
        action={
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" aria-hidden="true" />
            Add Scanner
          </Button>
        }
      />
      <div className="mt-5">
        <DataTable
          caption="Scanners"
          head="soft"
          columns={columns}
          rows={scanners.data}
          rowKey={(s) => s.id}
          loading={scanners.isPending}
          error={scanners.error}
          onRetry={() => scanners.refetch()}
          minWidth={860}
          empty={<EmptyState icon={QrCode} title="No scanners yet" text="Add a scanner login for each gate. Staff sign in with its code to check in attendees." />}
        />
      </div>
      <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl bg-hex-eff6ff px-4 py-3 text-[13px] text-hex-1e40af">
        <Info className="size-4 shrink-0 text-hex-2563eb" aria-hidden="true" />
        Scanner staff log in at
        <a
          href={scanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-5 items-center gap-1 rounded bg-[#1E40AF] px-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
        >
          {scanUrl.replace(/^https?:\/\//, "")}
          <ArrowUpRight className="size-3" aria-hidden="true" />
        </a>
        with the login code. Each ticket QR is valid for a single entry.
      </p>

      {adding && <ScannerModal eventId={eventId} existing={(scanners.data ?? []).map((s) => s.name)} onClose={() => setAdding(false)} onCreated={(s) => setShowing(s)} />}
      {showing && <ShowQr eventId={eventId} scanner={showing} scanUrl={scanUrl} onClose={() => setShowing(null)} />}
      {deleting && <DeleteScanner eventId={eventId} scanner={deleting} onClose={() => setDeleting(null)} />}
    </Card>
  );
}

function ShowQr({ eventId, scanner, scanUrl, onClose }: { eventId: string; scanner: ScannerAccount; scanUrl: string; onClose: () => void }) {
  const fetched = useScannerCode(eventId, scanner);
  const code = scanner.access_code || fetched.data;
  return (
    <Modal
      title={scanner.name}
      subtitle="Scanner login code"
      icon={QrCode}
      width={420}
      onClose={onClose}
      footer={
        <Button variant="neutral" onClick={onClose}>
          Close
        </Button>
      }
    >
      {code ? (
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-xl border border-line bg-surface p-4">
            <QRCode value={code} size={196} fgColor="#131B2E" title={`Login code for ${scanner.name}`} />
          </div>
          <div className="flex items-center gap-2">
            <code className="rounded-md bg-hex-f4f4f5 px-3 py-1.5 text-[15px] font-semibold tracking-wide text-ink">{code}</code>
            <Button variant="outline" size="sm" onClick={() => writeClipboard(code)}>
              <Copy className="size-3.5" aria-hidden="true" />
              Copy
            </Button>
          </div>
          <p className="text-center text-xs text-body">Open {scanUrl.replace(/^https?:\/\//, "")} on the gate device and sign in with this code.</p>
        </div>
      ) : fetched.isError ? (
        <ErrorState error={fetched.error} onRetry={() => fetched.refetch()} />
      ) : fetched.isPending ? (
        <div className="flex flex-col items-center gap-4 py-2" role="status" aria-busy="true" aria-label="Loading login code">
          <Skeleton className="size-[220px] rounded-xl" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-20" />
          </div>
          <Skeleton className="h-3 w-64" />
        </div>
      ) : (
        <p>This scanner has no login code.</p>
      )}
    </Modal>
  );
}

function DeleteScanner({ eventId, scanner, onClose }: { eventId: string; scanner: ScannerAccount; onClose: () => void }) {
  const remove = useDeleteScanner(eventId);
  return (
    <ConfirmDialog
      title={`Delete ${scanner.name}?`}
      icon={Trash2}
      confirmLabel="Delete Scanner"
      busy={remove.isPending}
      error={remove.isError ? (remove.error instanceof Error ? remove.error.message : "The scanner couldn't be deleted.") : null}
      onClose={onClose}
      onConfirm={() =>
        !remove.isPending &&
        remove.mutate(scanner.id, {
          onSuccess: () => {
            toast.success(`${scanner.name} deleted`);
            onClose();
          },
        })
      }
    >
      <p>Staff signed in with this code will be logged out and can&apos;t scan tickets any more. This can&apos;t be undone.</p>
    </ConfirmDialog>
  );
}

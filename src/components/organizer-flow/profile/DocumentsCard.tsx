"use client";

// Figma 18: "Document Verification": pick a file and its type, upload, then the list with Approved / Pending.
import React, { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { FileText, Trash2, Upload, X } from "lucide-react";
import type { OrganizerDoc, OrganizerProfile } from "@/lib/api/organizers";
import { DOC_TYPES, KYC_ACCEPT, KYC_MAX_MB, docFileName, errorText, kycUploadSchema, useDeleteOrganizerDoc, useMyOrganizerDocs, useUploadOrganizerDoc } from "@/lib/organizer-flow/profile";
import { safeHttpUrl } from "@/lib/security";
import { validate } from "@/lib/validation";
import { Button, ErrorState, IconButton, Skeleton, StatusBadge, cx } from "../ui/kit";
import { Select } from "../ui/form";
import { formatDate } from "../ui/format";
import { ConfirmDialog } from "../ui/modal";
import { Panel, PanelTitle } from "./parts";

export function DocumentsCard({ org }: { org: OrganizerProfile }) {
  // GET organizers/me/ may already carry the documents; the dedicated list is used when it doesn't.
  const embedded = Array.isArray(org.verification_docs) ? org.verification_docs : null;
  const listed = useMyOrganizerDocs(!embedded);
  const docs = embedded ?? listed.data;
  const upload = useUploadOrganizerDoc();
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<string>(DOC_TYPES[0]);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<OrganizerDoc | null>(null);
  const input = useRef<HTMLInputElement>(null);
  // "Upload Document" with nothing chosen opens the picker and uploads what is picked.
  const sendAfterPick = useRef(false);

  const send = (chosen = file) => {
    if (!chosen || upload.isPending) return;
    upload.mutate(
      { file: chosen, docType },
      {
        onSuccess: () => {
          toast.success("Document uploaded");
          setFile(null);
        },
        onError: (err) => setError(errorText(err)),
      },
    );
  };

  const pick = (files: File[]) => {
    const auto = sendAfterPick.current;
    sendAfterPick.current = false;
    const next = files[0];
    if (!next) return;
    const check = validate(kycUploadSchema, next);
    if (!check.ok) {
      setFile(null);
      setError(Object.values(check.errors)[0] ?? "This file can't be uploaded");
      return;
    }
    setError("");
    setFile(next);
    if (auto) send(next);
  };

  const onUploadClick = () => {
    if (file) return send();
    sendAfterPick.current = true;
    input.current?.click();
  };

  return (
    <Panel className="flex flex-col p-4 sm:p-6">
      <PanelTitle title="Document Verification" subtitle="Upload PAN Card and Aadhaar Card for verification. Minimum 2 documents required." />
      <Dropzone input={input} file={file} onFiles={pick} onClear={() => setFile(null)} invalid={!!error} disabled={upload.isPending} />
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={onUploadClick} loading={upload.isPending} className="px-[18px]">
          {!upload.isPending && <Upload className="size-4" aria-hidden="true" />}
          Upload Document
        </Button>
        <label className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          <span className="whitespace-nowrap">Document type</span>
          <Select value={docType} onChange={(e) => setDocType(e.target.value)} options={DOC_TYPES.map((t) => ({ value: t, label: t }))} disabled={upload.isPending} className="w-[170px]" triggerClassName="h-10 font-normal" />
        </label>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-ink">Uploaded Documents</h3>
      <div className="mt-4 space-y-4">
        {!docs && listed.isError ? (
          <ErrorState error={listed.error} onRetry={() => listed.refetch()} className="py-6" />
        ) : !docs ? (
          [0, 1].map((i) => <Skeleton key={i} className="h-[62px] rounded-[10px]" />)
        ) : docs.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-line px-4 py-5 text-center text-[13px] text-body">No documents uploaded yet.</p>
        ) : (
          docs.map((doc) => <DocRow key={doc.id} doc={doc} onDelete={() => setDeleting(doc)} />)
        )}
      </div>
      {deleting && <DeleteDocDialog doc={deleting} onClose={() => setDeleting(null)} />}
    </Panel>
  );
}

function Dropzone({ input, file, onFiles, onClear, invalid, disabled }: { input: React.RefObject<HTMLInputElement | null>; file: File | null; onFiles: (files: File[]) => void; onClear: () => void; invalid?: boolean; disabled?: boolean }) {
  const hintId = useId();
  const [over, setOver] = useState(false);
  const open = () => {
    if (disabled) return;
    input.current?.click();
  };
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-describedby={hintId}
      aria-disabled={disabled || undefined}
      aria-label="Choose a document to upload"
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled && e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]);
      }}
      className={cx(
        "mt-[22px] flex min-h-[144px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-6 text-center transition-colors",
        invalid ? "border-destructive bg-hex-fef2f2" : over ? "border-brand-accent bg-blush" : "border-brand-accent bg-page hover:bg-blush",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span className="grid size-12 place-items-center rounded-full bg-blush text-brand-accent">
        <Upload className="size-5" aria-hidden="true" />
      </span>
      {file ? (
        <span className="mt-3 flex max-w-full items-center gap-2 text-sm font-semibold text-ink">
          <span className="truncate">{file.name}</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            aria-label="Remove chosen file"
            className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full bg-hex-f4f4f5 text-body hover:text-ink"
          >
            <X className="size-3" />
          </button>
        </span>
      ) : (
        <span className="mt-3 text-sm font-semibold text-ink">Drag &amp; drop or click to upload</span>
      )}
      <span id={hintId} className="mt-1.5 text-xs text-body">
        JPG, JPEG, PNG, PDF · max {KYC_MAX_MB}MB
      </span>
      <input
        ref={input}
        type="file"
        accept={KYC_ACCEPT}
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          if (e.target.files?.length) onFiles([...e.target.files]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function DocRow({ doc, onDelete }: { doc: OrganizerDoc; onDelete: () => void }) {
  const name = docFileName(doc);
  const href = safeHttpUrl(doc.file);
  const meta = [doc.doc_type && doc.doc_type !== name ? doc.doc_type : null, `Uploaded ${formatDate(doc.uploaded_at)}`].filter(Boolean).join(" · ");
  return (
    <div className="flex items-center gap-3 rounded-[10px] border border-line bg-surface p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
        <FileText className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="block truncate text-[13px] font-semibold text-ink hover:text-brand-accent hover:underline" title={`Open ${name}`}>
            {name}
          </a>
        ) : (
          <div className="truncate text-[13px] font-semibold text-ink">{name}</div>
        )}
        <div className="truncate text-xs text-body">{meta}</div>
      </div>
      {doc.status === "rejected" ? (
        <span title={doc.rejection_reason || undefined}>
          <StatusBadge label="Rejected" tone="red" />
        </span>
      ) : (
        <StatusBadge label={doc.status === "approved" || (!doc.status && doc.reviewed) ? "Approved" : "Pending"} tone={doc.status === "approved" || (!doc.status && doc.reviewed) ? "green" : "amber"} />
      )}
      {!doc.reviewed && (
        <IconButton label={`Delete ${name}`} tone="red" onClick={onDelete} className="size-7">
          <Trash2 className="size-3.5" aria-hidden="true" />
        </IconButton>
      )}
    </div>
  );
}

function DeleteDocDialog({ doc, onClose }: { doc: OrganizerDoc; onClose: () => void }) {
  const remove = useDeleteOrganizerDoc();
  const [error, setError] = useState<string | null>(null);
  const confirm = () => {
    if (remove.isPending) return;
    setError(null);
    remove.mutate(doc.id, {
      onSuccess: () => {
        toast.success("Document deleted");
        onClose();
      },
      onError: (err) => setError(errorText(err)),
    });
  };
  return (
    <ConfirmDialog title="Delete this document?" icon={Trash2} confirmLabel="Delete Document" onConfirm={confirm} onClose={onClose} busy={remove.isPending} error={error}>
      <p>
        <span className="font-semibold text-ink">{docFileName(doc)}</span> will be removed from your verification. You can upload it again later.
      </p>
    </ConfirmDialog>
  );
}

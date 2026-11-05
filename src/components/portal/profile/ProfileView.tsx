"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FileText, Landmark, Pencil, Store, Trash2, Upload } from "lucide-react";
import { useOnboardForm } from "@/components/organizer/OnboardFields";
import { BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { Badge, Crumbs, DetailHeader, KeyValues, OUTLINE, PAGE, Panel, SUCCESS } from "@/components/portal/ui/DetailKit";
import { Field, Modal, ModalButton, SelectInput, TextArea, TextInput } from "@/components/portal/ui/Modal";
import { apiFieldErrors } from "@/lib/api/client";
import type { OrganizerProfile } from "@/lib/api/organizers";
import { ORGANIZER_DASHBOARD } from "@/lib/organizer";
import { formatDate, toPayout, type KycDoc } from "@/lib/portal/peopleAdapters";
import { isNotFound, useDeleteDoc, useMyDocs, useMyOrganizer, useUpdateMyOrganizer, useUploadDoc } from "@/lib/portal/peopleQueries";
import { safeHttpUrl } from "@/lib/security";
import { useCurrentUser, usePortalRole } from "@/lib/session";
import { kycFileSchema, orgUpdateSchema, payoutAccountSchema, validate } from "@/lib/validation";

const errorText = (err: unknown) => (err instanceof Error ? err.message : "That didn't work. Please try again.");
const without = (errors: Record<string, string>, field: string) => Object.fromEntries(Object.entries(errors).filter(([key]) => key !== field));

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className="mt-1 block text-[11px] text-[#BA1A1A]">
      {message}
    </span>
  );
}

function AccountPanel() {
  const me = useCurrentUser().data;
  return (
    <Panel
      title="Account"
      action={
        <Link href="/account" className="text-xs font-medium text-brand-accent hover:underline">
          Account settings →
        </Link>
      }
    >
      <KeyValues
        items={[
          { label: "Name", value: me?.name || "—" },
          {
            label: "Email",
            node: (
              <span title={me?.email} className="block truncate">
                {me?.email || "—"}
              </span>
            ),
          },
          { label: "Phone", value: me?.phone || "—" },
          { label: "City", value: me?.city || "—" },
          { label: "Role", value: me?.role || "—" },
          { label: "Member Since", value: formatDate(me?.date_joined ?? "") },
        ]}
      />
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Onboarding                                                           */
/* ------------------------------------------------------------------ */

function OnboardPanel() {
  const form = useOnboardForm(() => {
    toast.success("Organizer profile created");
  });
  return (
    <div className="mx-auto mt-6 max-w-xl">
      <Panel title="Create your organizer profile">
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            form.submit();
          }}
        >
          <p className="text-[13px] leading-5 text-[#6C6C6C]">Name your organization to get started. You can add details, KYC documents and a payout account next.</p>
          <Field label="Organization name" required>
            <TextInput value={form.name} onChange={(e) => form.setName(e.target.value)} maxLength={200} aria-invalid={!!form.error} />
            <FieldError message={form.error} />
          </Field>
          <button type="submit" disabled={form.pending} className={`${SUCCESS} disabled:cursor-not-allowed disabled:opacity-50`}>
            <Store className="size-4" /> {form.pending ? "Creating..." : "Create Organizer Profile"}
          </button>
        </form>
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Organization details                                                 */
/* ------------------------------------------------------------------ */

type OrgKey = "organization_name" | "short_bio" | "phone" | "address" | "city" | "country" | "tax_id";

const ORG_FIELDS: { key: OrgKey; label: string; multiline?: boolean }[] = [
  { key: "organization_name", label: "Organization Name" },
  { key: "short_bio", label: "About", multiline: true },
  { key: "phone", label: "Phone" },
  { key: "address", label: "Address", multiline: true },
  { key: "city", label: "City" },
  { key: "country", label: "Country" },
  { key: "tax_id", label: "Tax ID" },
];

const valueOf = (org: OrganizerProfile, key: OrgKey) => (typeof org[key] === "string" ? (org[key] as string) : "");

function EditOrgModal({ org, onClose }: { org: OrganizerProfile; onClose: () => void }) {
  const fields = ORG_FIELDS;
  const update = useUpdateMyOrganizer();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.key, valueOf(org, f.key)])) as Record<OrgKey, string>);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = () => {
    const patch = Object.fromEntries(fields.filter((f) => values[f.key].trim() !== valueOf(org, f.key).trim()).map((f) => [f.key, values[f.key]]));
    if (!Object.keys(patch).length) return onClose();
    const form = validate(orgUpdateSchema, patch);
    setErrors(form.errors);
    if (!form.ok) return;
    update.mutate(form.data, {
      onSuccess: () => {
        toast.success("Organization details saved");
        onClose();
      },
      onError: (err) => {
        setErrors(apiFieldErrors(err));
        toast.error(errorText(err));
      },
    });
  };

  return (
    <Modal
      title="Edit organization details"
      icon={Pencil}
      width={560}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" disabled={update.isPending} onClick={save}>
            {update.isPending ? "Saving..." : "Save Changes"}
          </ModalButton>
        </>
      }
    >
      {fields.map((f) => {
        const Control = f.multiline ? TextArea : TextInput;
        return (
          <Field key={f.key} label={f.label} required={f.key === "organization_name"}>
            <Control
              value={values[f.key]}
              onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => {
                setValues((v) => ({ ...v, [f.key]: e.target.value }));
                setErrors((current) => without(current, f.key));
              }}
              aria-invalid={!!errors[f.key]}
            />
            <FieldError message={errors[f.key]} />
          </Field>
        );
      })}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Payout account                                                       */
/* ------------------------------------------------------------------ */

const PAYOUT_FIELDS = [
  { key: "account_holder_name", label: "Account Holder Name" },
  { key: "bank_name", label: "Bank Name" },
  { key: "account_number", label: "Account Number" },
  { key: "ifsc", label: "IFSC" },
  { key: "branch_name", label: "Branch Name" },
] as const;

function PayoutModal({ org, onClose }: { org: OrganizerProfile; onClose: () => void }) {
  const update = useUpdateMyOrganizer();
  const current = org.payout_account;
  const [values, setValues] = useState({
    account_holder_name: current?.account_holder_name ?? "",
    bank_name: current?.bank_name ?? "",
    // Never prefilled: the full number stays out of the page even when the API returns it.
    account_number: "",
    ifsc: current?.ifsc ?? "",
    branch_name: current?.branch_name ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = () => {
    const form = validate(payoutAccountSchema, { account_type: "bank_account", ...values });
    setErrors(form.errors);
    if (!form.ok) return;
    update.mutate(
      { payout_account: form.data },
      {
        onSuccess: () => {
          toast.success("Payout account saved");
          onClose();
        },
        onError: (err) => {
          const fields = apiFieldErrors(err);
          setErrors(fields);
          toast.error(errorText(err));
        },
      },
    );
  };

  return (
    <Modal
      title={current ? "Update payout account" : "Add payout account"}
      subtitle="Withdrawals are paid to this bank account."
      icon={Landmark}
      width={520}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="primary" disabled={update.isPending} onClick={save}>
            {update.isPending ? "Saving..." : "Save Account"}
          </ModalButton>
        </>
      }
    >
      {PAYOUT_FIELDS.map((f) => (
        <Field key={f.key} label={f.label} required hint={f.key === "account_number" && current ? "Enter the full number again to save any change." : undefined}>
          <TextInput
            value={values[f.key]}
            onChange={(e) => {
              setValues((v) => ({ ...v, [f.key]: f.key === "ifsc" ? e.target.value.toUpperCase() : e.target.value }));
              setErrors((current) => without(current, f.key));
            }}
            aria-invalid={!!errors[f.key]}
            autoComplete="off"
            inputMode={f.key === "account_number" ? "numeric" : undefined}
            maxLength={f.key === "account_number" ? 18 : f.key === "ifsc" ? 11 : 120}
          />
          <FieldError message={errors[f.key]} />
        </Field>
      ))}
    </Modal>
  );
}

const PAYOUT_STATUS = {
  not_started: { label: "Not Started", tone: "neutral" },
  pending: { label: "Pending", tone: "warning" },
  verified: { label: "Verified", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
} as const;

function PayoutPanel({ org }: { org: OrganizerProfile }) {
  const [open, setOpen] = useState(false);
  const payout = toPayout(org.payout_account);
  const status = org.payout_status ? PAYOUT_STATUS[org.payout_status] : null;
  return (
    <Panel
      title="Payout Account"
      action={
        <button type="button" onClick={() => setOpen(true)} className="text-xs font-medium text-brand-accent hover:underline cursor-pointer">
          {payout ? "Update" : "Add account"}
        </button>
      }
    >
      {status && (
        <div className="px-5 pt-4">
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
      )}
      {payout ? (
        <KeyValues
          items={[
            { label: "Account Holder", value: payout.holder || "—" },
            { label: "Bank", value: payout.bank || "—" },
            { label: "Account Number", value: payout.account || "—" },
            { label: "IFSC", value: payout.ifsc || "—" },
            { label: "Branch", value: payout.branch || "—" },
          ]}
        />
      ) : (
        <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">Add a bank account to receive withdrawals.</p>
      )}
      {open && <PayoutModal org={org} onClose={() => setOpen(false)} />}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* KYC documents                                                        */
/* ------------------------------------------------------------------ */

function DeleteDocModal({ doc, onClose }: { doc: KycDoc; onClose: () => void }) {
  const remove = useDeleteDoc();
  const confirm = () =>
    remove.mutate(doc.id, {
      onSuccess: () => {
        toast.success("Document deleted");
        onClose();
      },
      onError: (err) => toast.error(errorText(err)),
    });
  return (
    <Modal
      title="Delete this document?"
      subtitle={doc.name}
      icon={Trash2}
      tone="red"
      width={440}
      onClose={onClose}
      footer={
        <>
          <ModalButton onClick={onClose}>Cancel</ModalButton>
          <ModalButton variant="danger" disabled={remove.isPending} onClick={confirm}>
            {remove.isPending ? "Deleting..." : "Delete"}
          </ModalButton>
        </>
      }
    >
      <p className="text-[13px] text-[#6C6C6C]">The file is removed from your KYC submission. You can upload it again later.</p>
    </Modal>
  );
}

const DOC_TYPES = ["PAN", "GST Certificate", "Address Proof", "Bank Proof", "Other"];

function DocsPanel() {
  const docs = useMyDocs(true);
  const upload = useUploadDoc();
  const input = useRef<HTMLInputElement>(null);
  const [deleting, setDeleting] = useState<KycDoc | null>(null);
  const [docType, setDocType] = useState(DOC_TYPES[0]!);

  const onFile = (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    const check = validate(kycFileSchema, file);
    if (!check.ok) return void toast.error(Object.values(check.errors)[0] ?? "This file can't be uploaded");
    upload.mutate({ file, docType }, {
      onSuccess: () => toast.success("Document uploaded"),
      onError: (err) => toast.error(errorText(err)),
    });
  };

  return (
    <Panel
      title="KYC Documents"
      action={
        <div className="flex flex-wrap items-center justify-end gap-3">
          <SelectInput aria-label="Document type" value={docType} onChange={(e) => setDocType(e.target.value)} options={DOC_TYPES} className="!h-8 w-40 !text-xs" />
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" aria-label="Choose a KYC document" onChange={(e) => onFile(e.target.files?.[0])} />
          <button type="button" disabled={upload.isPending} onClick={() => input.current?.click()} className="flex items-center gap-1 text-xs font-medium text-brand-accent hover:underline disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer">
            <Upload className="size-3.5" /> {upload.isPending ? "Uploading..." : "Upload"}
          </button>
        </div>
      }
    >
      <DataState query={docs} empty={!docs.data?.length} emptyLabel="No documents uploaded yet. PDF, JPG, PNG or WebP, up to 10 MB.">
        <ul className="space-y-2.5 p-4">
          {docs.data?.map((d) => {
            const href = safeHttpUrl(d.file);
            return (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3.5 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-zinc-100 text-zinc-500">
                    <FileText className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="break-words text-[13px] font-semibold text-zinc-900">{d.name}</div>
                    <div className="text-[11px] text-[#6C6C6C]">Uploaded {d.uploadedAt}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={d.reviewed ? "success" : "warning"}>{d.reviewed ? "Reviewed" : "In review"}</Badge>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-accent hover:underline">
                      View
                    </a>
                  )}
                  {!d.reviewed && (
                    <button type="button" onClick={() => setDeleting(d)} className="text-xs font-semibold text-[#BA1A1A] hover:underline cursor-pointer">
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </DataState>
      {deleting && <DeleteDocModal doc={deleting} onClose={() => setDeleting(null)} />}
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

function OrganizerProfileBody({ org }: { org: OrganizerProfile }) {
  const [editing, setEditing] = useState(false);
  const details = ORG_FIELDS.map((f) => ({ label: f.label, value: valueOf(org, f.key) || "—" }));
  const verified = org.is_verified === true;

  return (
    <>
      <DetailHeader title={org.organization_name || "Organizer profile"} subtitle={verified ? "Your organization is verified." : "Your organization is waiting for verification."}>
        <Badge tone={verified ? "success" : "warning"}>{verified ? "Verified" : "Pending Review"}</Badge>
        <button type="button" onClick={() => setEditing(true)} className={OUTLINE}>
          <Pencil className="size-4" /> Edit Details
        </button>
      </DetailHeader>

      {!verified && (
        <div className="mt-4">
          <BackendNotice>Upload your KYC documents below. You can create events once an admin verifies your organization.</BackendNotice>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_420px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Panel title="Organization Details">
            <KeyValues items={details} />
          </Panel>
          <DocsPanel />
        </div>
        <div className="space-y-4">
          <PayoutPanel org={org} />
          <AccountPanel />
        </div>
      </div>

      {editing && <EditOrgModal org={org} onClose={() => setEditing(false)} />}
    </>
  );
}

function OrganizerProfilePage() {
  const query = useMyOrganizer();
  const org = query.data;
  const none = isNotFound(query.error) || (query.isSuccess && !org?.id && !org?.organization_name);
  if (none) return <OnboardPanel />;
  return <DataState query={query}>{org && <OrganizerProfileBody org={org} />}</DataState>;
}

export function ProfileView() {
  const admin = usePortalRole() === "admin";
  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform", href: ORGANIZER_DASHBOARD }, { label: "My Profile" }]} />
      {admin ? (
        <div className="mt-5 max-w-2xl">
          <AccountPanel />
        </div>
      ) : (
        <OrganizerProfilePage />
      )}
    </div>
  );
}

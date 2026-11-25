"use client";

import React, { useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { Check, FileText } from "lucide-react";
import { PublishOrganizerModal, ReactivateModal, RejectKycModal, RequestDocumentsModal, SuspendUserModal, VerifyOrganizerModal } from "@/components/portal/modals/AccountModals";
import { BACKEND_PENDING, BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { Badge, Crumbs, DANGER, DetailHeader, DetailSkeleton, KeyValues, OUTLINE, PAGE, Panel, Stat, SUCCESS } from "@/components/portal/ui/DetailKit";
import { ADMIN_ORGANIZERS, ADMIN_EVENTS } from "@/lib/organizer";
import { displayId, organizerName, verificationOf, type KycDoc, type Person } from "@/lib/portal/peopleAdapters";
import { downloadKycFile, isNotFound, openKycFile, useAdminUser } from "@/lib/portal/peopleQueries";

const VERIFICATION = {
  pending: { label: "Pending", badge: "Pending Review", tone: "warning" },
  verified: { label: "Verified", badge: "Verified", tone: "success" },
  rejected: { label: "Rejected", badge: "Rejected", tone: "danger" },
} as const;

const PENDING_BTN = "disabled:cursor-not-allowed disabled:opacity-50";

function Unavailable({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">{children}</p>;
}

function KycDocRow({ doc, verified }: { doc: KycDoc; verified: boolean }) {
  const [busy, setBusy] = useState(false);
  const run = async (action: typeof openKycFile) => {
    setBusy(true);
    try {
      await action(doc.id, doc.name);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "This document couldn't be loaded.");
    } finally {
      setBusy(false);
    }
  };
  const ok = doc.reviewed || verified;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3.5 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-zinc-100 text-zinc-500">
          <FileText className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="break-words text-[13px] font-semibold text-zinc-900">{doc.name}</div>
          <div className="text-[11px] text-[#6C6C6C]">Uploaded {doc.uploadedAt}</div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Badge tone={ok ? "success" : "warning"}>{ok ? "Reviewed" : "Not reviewed"}</Badge>
        <button type="button" disabled={busy || !doc.id} onClick={() => run(openKycFile)} className={`text-xs font-semibold text-brand-accent hover:underline cursor-pointer ${PENDING_BTN}`}>
          View
        </button>
        <button type="button" disabled={busy || !doc.id} onClick={() => run(downloadKycFile)} className={`text-xs font-semibold text-brand-accent hover:underline cursor-pointer ${PENDING_BTN}`}>
          Download
        </button>
      </div>
    </li>
  );
}

function Business({ organizer }: { organizer: Person }) {
  const info = organizer.organizer;
  const rows = [
    { label: "Legal Entity", value: organizerName(organizer) },
    { label: "Contact", value: organizer.name },
    { label: "Phone", value: info?.phone || organizer.phone || "—" },
    { label: "Tax ID", value: info?.taxId || "—" },
    { label: "City", value: info?.city || organizer.city || "—" },
    { label: "Country", value: info?.country || "—" },
    { label: "Address", value: info?.address || "—" },
    { label: "About", value: info?.bio || "—" },
  ];
  return <KeyValues items={[...rows, { label: "Account", node: <Badge tone={organizer.status === "active" ? "success" : "danger"}>{organizer.status === "active" ? "Active" : "Suspended"}</Badge> }]} />;
}

export function OrganizerDetailView({ id }: { id: string }) {
  const query = useAdminUser(id);
  const [modal, setModal] = useState<"verify" | "suspend" | "reactivate" | "publish" | "reject" | "documents" | null>(null);
  if (isNotFound(query.error)) notFound();

  const organizer = query.data;
  if (!organizer) {
    return (
      <div className={PAGE}>
        <Crumbs items={[{ label: "Platform" }, { label: "Organizers", href: ADMIN_ORGANIZERS }, { label: "Organizer" }]} />
        <DataState query={query} skeleton={<DetailSkeleton />}>{null}</DataState>
      </div>
    );
  }

  const name = organizerName(organizer);
  const verification = verificationOf(organizer);
  const kyc = VERIFICATION[verification ?? "pending"];
  const verified = verification === "verified";
  const docs = organizer.docs;
  const reviewedDocs = docs.filter((d) => d.reviewed || verified).length;
  const payout = organizer.organizer?.payout;
  const events = organizer.organizer?.events ?? null;
  const profileId = organizer.organizer?.profileId;
  const published = organizer.organizer?.published;

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Organizers", href: ADMIN_ORGANIZERS }, { label: name }]} />
      <DetailHeader title={name} subtitle={`${displayId("ORG", organizer.id)} • ${organizer.email} • Registered ${organizer.registeredDate}`}>
        <button type="button" onClick={() => setModal("documents")} disabled={!profileId} className={`${OUTLINE} ${PENDING_BTN}`}>
          Request Documents
        </button>
        <button type="button" onClick={() => setModal("reject")} disabled={!profileId || verified || verification === "rejected"} className={`${OUTLINE} ${PENDING_BTN}`}>
          Reject KYC
        </button>
        {profileId && (
          <button type="button" onClick={() => setModal("publish")} className={OUTLINE}>
            {published ? "Unpublish" : "Publish"}
          </button>
        )}
        {organizer.status === "active" ? (
          <button type="button" onClick={() => setModal("suspend")} className={DANGER}>
            Suspend
          </button>
        ) : (
          <button type="button" onClick={() => setModal("reactivate")} className={OUTLINE}>
            Reactivate
          </button>
        )}
        {organizer.organizer && !verified && (
          <button type="button" onClick={() => setModal("verify")} className={SUCCESS}>
            <Check className="size-4" /> Approve KYC
          </button>
        )}
      </DetailHeader>

      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Organizer summary">
        <Stat label="Events Hosted" value={events === null ? "—" : events.toLocaleString("en-US")} note={events === null ? BACKEND_PENDING : "All time"} tone={events === null ? "warning" : "success"} />
        <Stat label="Total Bookings" value={organizer.bookings === null ? "—" : organizer.bookings.toLocaleString("en-US")} note={organizer.bookings === null ? BACKEND_PENDING : "All time"} tone={organizer.bookings === null ? "warning" : "success"} />
        <Stat label="Lifetime GMV" value={organizer.gmv ?? "—"} note={organizer.gmv ? "All time" : BACKEND_PENDING} tone={organizer.gmv ? "success" : "warning"} />
        <Stat label="KYC Status" value={kyc.label} note={verification === "rejected" && organizer.organizer?.kycRejectionReason ? organizer.organizer.kycRejectionReason : docs.length ? `${reviewedDocs} of ${docs.length} ${docs.length === 1 ? "doc" : "docs"} reviewed` : "No documents uploaded"} tone="warning" />
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_420px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Panel title="KYC Documents" action={<Badge tone={kyc.tone}>{kyc.badge}</Badge>}>
            {docs.length ? (
              <ul className="space-y-2.5 p-4">
                {docs.map((d) => (
                  <KycDocRow key={d.id || d.name} doc={d} verified={verified} />
                ))}
              </ul>
            ) : (
              <Unavailable>No KYC documents have been uploaded yet.</Unavailable>
            )}
          </Panel>

          <Panel
            title="Events Hosted"
            action={
              <Link href={ADMIN_EVENTS} className="text-xs font-medium text-brand-accent hover:underline">
                View all →
              </Link>
            }
          >
            <Unavailable>A per-organizer event list isn&apos;t available yet.</Unavailable>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Business Information">
            <Business organizer={organizer} />
          </Panel>
          <Panel title="Payout Account">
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
              <Unavailable>Payout setup is pending.</Unavailable>
            )}
          </Panel>
          <Panel title="Internal Notes">
            <div className="p-5">
              <BackendNotice>Saving internal notes is coming soon.</BackendNotice>
            </div>
          </Panel>
        </div>
      </div>

      {modal === "verify" && <VerifyOrganizerModal organizer={organizer} onClose={() => setModal(null)} />}
      {modal === "publish" && <PublishOrganizerModal organizer={organizer} onClose={() => setModal(null)} />}
      {modal === "suspend" && <SuspendUserModal user={organizer} onClose={() => setModal(null)} />}
      {modal === "reactivate" && <ReactivateModal user={organizer} onClose={() => setModal(null)} />}
      {modal === "reject" && <RejectKycModal organizer={organizer} onClose={() => setModal(null)} />}
      {modal === "documents" && <RequestDocumentsModal organizer={organizer} onClose={() => setModal(null)} />}
    </div>
  );
}

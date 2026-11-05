"use client";

import React, { useState } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, FileText } from "lucide-react";
import { TextArea } from "@/components/portal/ui/Modal";
import { Badge, Crumbs, DetailHeader, KeyValues, OUTLINE, PAGE, Panel, Stat, SUCCESS } from "@/components/portal/ui/DetailKit";
import { ORGANIZER_SAMPLE, ORGANIZER_SAMPLE_ID } from "@/data/organizerDetails";
import { ORGANIZER_DIRECTORY, ORGANIZER_EVENTS } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const fmt = (n: number) => n.toLocaleString("en-US");
const VERIFICATION = {
  pending: { label: "Pending", badge: "Pending Review", tone: "warning" },
  verified: { label: "Verified", badge: "Verified", tone: "success" },
  rejected: { label: "Rejected", badge: "Rejected", tone: "danger" },
} as const;

export function OrganizerDetailView({ id }: { id: string }) {
  const router = useRouter();
  const organizer = usePortalStore((s) => s.organizers.find((o) => o.id === id));
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  if (!organizer) notFound();

  const sample = id === ORGANIZER_SAMPLE_ID ? ORGANIZER_SAMPLE : null;
  const kyc = VERIFICATION[organizer.verification];
  const docs = sample?.documents ?? null;
  const verifiedDocs = docs?.filter((d) => d.status === "verified").length;
  const fallback = [
    { label: "Legal Entity", value: organizer.name },
    { label: "Account", value: organizer.account === "active" ? "Active" : "Suspended" },
  ];

  const finish = (message: string) => {
    toast.success(message);
    router.push(ORGANIZER_DIRECTORY);
  };

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform Ops" }, { label: "Organizers", href: ORGANIZER_DIRECTORY }, { label: organizer.name }]} />
      <DetailHeader title={organizer.name} subtitle={`${organizer.id} • ${organizer.email} • Registered ${sample?.registered ?? organizer.registeredYear}`}>
        <button
          type="button"
          onClick={() => {
            portalActions.setVerification(id, "pending", "Documents requested");
            finish(`Documents requested from ${organizer.name}`);
          }}
          className={OUTLINE}
        >
          Request Documents
        </button>
        <button
          type="button"
          onClick={() => {
            portalActions.setVerification(id, "rejected", "KYC rejected by admin");
            finish(`KYC rejected for ${organizer.name}`);
          }}
          className={OUTLINE}
        >
          Reject KYC
        </button>
        <button
          type="button"
          onClick={() => {
            portalActions.setVerification(id, "verified");
            finish(`KYC approved for ${organizer.name}`);
          }}
          className={SUCCESS}
        >
          <Check className="size-4" /> Approve KYC
        </button>
      </DetailHeader>

      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Organizer summary">
        <Stat label="Events Hosted" value={String(organizer.events)} note={organizer.eventsNote} />
        <Stat label="Total Bookings" value={fmt(organizer.bookings)} note={sample?.bookingsNote ?? "Sample total"} />
        <Stat label="Lifetime GMV" value={organizer.gmv} note={sample?.gmvNote ?? "Sample total"} />
        <Stat label="KYC Status" value={kyc.label} note={docs ? `${verifiedDocs} of ${docs.length} docs verified` : (organizer.verificationNote ?? "No documents in sample")} tone="warning" />
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_420px] lg:items-start">
        <div className="min-w-0 space-y-4">
          <Panel title="KYC Documents" action={<Badge tone={kyc.tone}>{kyc.badge}</Badge>}>
            {docs ? (
              <ul className="space-y-2.5 p-4">
                {docs.map((d) => {
                  const ok = d.status === "verified" || organizer.verification === "verified";
                  return (
                    <li key={d.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3.5 py-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-zinc-100 text-zinc-500">
                          <FileText className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-zinc-900">{d.name}</div>
                          <div className="text-[11px] text-[#6C6C6C]">{d.meta}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge tone={ok ? "success" : "danger"}>{ok ? "Verified" : "Action Required"}</Badge>
                        <button type="button" onClick={() => toast(`${d.name} preview`, { description: "Sample records have no file attached." })} className="text-xs font-semibold text-brand-accent hover:underline cursor-pointer">
                          View
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">No KYC documents have been uploaded yet.</p>
            )}
          </Panel>

          <Panel
            title="Events Hosted"
            action={
              <Link href={ORGANIZER_EVENTS} className="text-xs font-medium text-brand-accent hover:underline">
                View all →
              </Link>
            }
          >
            {sample ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-[13px]">
                  <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                    <tr>
                      {["Event", "Date", "Tickets Sold", "Status"].map((h, i) => (
                        <th key={h} className={`py-2.5 text-left font-semibold ${i === 0 ? "px-5" : ""}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sample.events.map((e) => (
                      <tr key={e.name} className="border-t border-zinc-100">
                        <td className="px-5 py-3">
                          <div className="font-medium text-zinc-900">{e.name}</div>
                          <div className="text-[11px] text-[#6C6C6C]">{e.venue}</div>
                        </td>
                        <td>{e.date}</td>
                        <td>{e.sold}</td>
                        <td className="pr-5">
                          <Badge tone={e.status === "Published" ? "success" : "neutral"}>{e.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">Event records for this sample organizer aren&apos;t available yet.</p>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Business Information">
            <KeyValues
              items={[
                ...(sample?.business ?? fallback.slice(0, 1)),
                { label: "Account", node: <Badge tone={organizer.account === "active" ? "success" : "danger"}>{organizer.account === "active" ? "Active" : "Suspended"}</Badge> },
              ]}
            />
          </Panel>
          <Panel title="Payout Account">{sample ? <KeyValues items={sample.payout} /> : <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">Payout setup is pending.</p>}</Panel>
          <Panel title="Internal Notes">
            <div className="p-5">
              {notes.map((n, i) => (
                <p key={i} className="mb-2 whitespace-pre-wrap rounded-md bg-zinc-50 p-2.5 text-xs text-zinc-900">
                  {n}
                </p>
              ))}
              <label className="block text-[13px] font-medium text-zinc-800">
                Add a note
                <TextArea className="mt-1.5" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Visible only to admins..." />
              </label>
              <button
                type="button"
                onClick={() => {
                  if (!note.trim()) return toast("Write a note first");
                  setNotes((list) => [note.trim(), ...list]);
                  setNote("");
                  toast("Note added for this visit", { description: "Notes aren't stored until the admin APIs are connected." });
                }}
                className={`${OUTLINE} mt-3`}
              >
                Save Note
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

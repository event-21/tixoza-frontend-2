"use client";

import React, { useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { ReactivateModal, SuspendUserModal } from "@/components/portal/modals/AccountModals";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { Badge, Crumbs, DANGER, DetailHeader, KeyValues, OUTLINE, PAGE, Panel, Stat, SUCCESS } from "@/components/portal/ui/DetailKit";
import { USER_SAMPLE, USER_SAMPLE_ID, type UserHistoryRow } from "@/data/organizerDetails";
import { ORGANIZER_FINANCE, ORGANIZER_USERS } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const HISTORY_TONE: Record<UserHistoryRow["status"], "success" | "warning" | "danger"> = { Confirmed: "success", Refunded: "warning", Cancelled: "danger" };

export function UserDetailView({ id }: { id: string }) {
  const numericId = Number(id.replace(/^USR-/, ""));
  const user = usePortalStore((s) => s.users.find((u) => u.id === numericId));
  const [modal, setModal] = useState<"suspend" | "reactivate" | "export" | null>(null);
  if (!user) notFound();

  const sample = user.id === USER_SAMPLE_ID ? USER_SAMPLE : null;
  const suspended = user.status === "suspended";

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Users", href: ORGANIZER_USERS }, { label: user.name }]} />
      <DetailHeader title={user.name} subtitle={`USR-${user.id} • Registered ${user.registeredDate}, ${user.registeredTime}`}>
        <button type="button" onClick={() => toast.success(`Password reset sent to ${user.email}`, { description: "Sample only. No email is sent." })} className={OUTLINE}>
          Reset Password
        </button>
        <button type="button" onClick={() => setModal("export")} className={OUTLINE}>
          <Download className="size-4" /> Export Data
        </button>
        {suspended ? (
          <button type="button" onClick={() => setModal("reactivate")} className={SUCCESS}>
            Reactivate
          </button>
        ) : (
          <button type="button" onClick={() => setModal("suspend")} className={DANGER}>
            Suspend User
          </button>
        )}
      </DetailHeader>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[340px_1fr] lg:items-start">
        <section className="rounded-lg border border-zinc-200 bg-white" aria-label="Profile">
          <div className="flex flex-col items-center border-b border-zinc-100 px-5 pb-4 pt-5">
            <span className="grid size-[72px] place-items-center rounded-full bg-[#FFE4E6] text-2xl font-bold text-brand-accent">{user.initials}</span>
            <h2 className="mt-3 text-lg font-semibold text-zinc-900">{user.name}</h2>
            <div className="mt-2">
              <Badge tone={suspended ? "danger" : "success"}>{suspended ? "Suspended" : "Active"}</Badge>
            </div>
            {user.suspensionReason && <p className="mt-1.5 text-xs font-medium text-rose-700">{user.suspensionReason}</p>}
          </div>
          <KeyValues
            columns={1}
            items={[
              { label: "Email", value: user.email },
              { label: "Phone", value: sample?.phone ?? "—" },
              { label: "City", value: sample?.city ?? "—" },
              { label: "Last Login", value: sample?.lastLogin ?? "—" },
              { label: "Verification", value: sample?.verification ?? "—" },
              { label: "Signup Source", value: sample?.signup ?? "—" },
            ]}
          />
        </section>

        <div className="min-w-0 space-y-4">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="User summary">
            <Stat label="Total Bookings" value={String(user.bookings)} note={sample?.stats.bookingsNote ?? "Sample total"} />
            <Stat label="Lifetime GMV" value={user.gmv ?? "₹0"} note={sample?.stats.gmvNote ?? "Sample total"} />
            <Stat label="Refunds" value={sample?.stats.refunds ?? "—"} note={sample?.stats.refundsNote ?? "No sample record"} tone="warning" />
            <Stat label="Events Attended" value={sample?.stats.attended ?? "—"} note={sample?.stats.attendedNote ?? "No sample record"} />
          </section>

          <Panel
            title="Booking History"
            action={
              <Link href={ORGANIZER_FINANCE} className="text-xs font-medium text-brand-accent hover:underline">
                View all →
              </Link>
            }
          >
            {sample ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                    <tr>
                      {["Order", "Event", "Date", "Amount", "Status", ""].map((h, i) => (
                        <th key={h || i} className={`py-2.5 text-left font-semibold ${i === 0 ? "px-5" : ""}`}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sample.history.map((h) => (
                      <tr key={h.order} className="border-t border-zinc-100">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-zinc-900">{h.order}</div>
                          <div className="text-[11px] text-[#6C6C6C]">{h.tickets}</div>
                        </td>
                        <td className="pr-4">{h.event}</td>
                        <td className="whitespace-nowrap pr-4">{h.date}</td>
                        <td className="pr-4">{h.amount}</td>
                        <td className="pr-4">
                          <Badge tone={HISTORY_TONE[h.status]}>{h.status}</Badge>
                        </td>
                        <td className="pr-5 text-right">
                          <Link href={`${ORGANIZER_FINANCE}/transactions/${h.order}`} className="text-xs font-semibold text-brand-accent hover:underline">
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">Booking records for this sample user aren&apos;t available yet.</p>
            )}
          </Panel>

          <Panel title="Activity Log">
            {sample ? (
              <ul className="space-y-3 p-5 text-[13px]">
                {sample.activity.map((a) => (
                  <li key={a.label} className="flex items-center justify-between gap-4">
                    <span className="text-zinc-800">• {a.label}</span>
                    <span className="shrink-0 text-xs text-[#6C6C6C]">{a.time}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">Activity for this sample user isn&apos;t available yet.</p>
            )}
          </Panel>
        </div>
      </div>

      {modal === "suspend" && <SuspendUserModal user={user} onClose={() => setModal(null)} />}
      {modal === "reactivate" && (
        <ReactivateModal
          subtitle={`${user.name} • USR-${user.id}`}
          suspendedOn="Sample record"
          reason={user.suspensionReason ?? "—"}
          onClose={() => setModal(null)}
          onConfirm={() => {
            portalActions.reactivateUser(user.id);
            toast.success(`${user.name} reactivated`);
          }}
        />
      )}
      {modal === "export" && (
        <ExportDataModal
          filename={`tixoza-user-${user.id}-sample.csv`}
          total={1}
          onClose={() => setModal(null)}
          rows={[
            ["User ID", "Name", "Email", "Registered", "Bookings", "GMV", "Status"],
            [`USR-${user.id}`, user.name, user.email, user.registeredDate, user.bookings, user.gmv ?? "", user.status],
          ]}
        />
      )}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { PasswordResetModal, ReactivateModal, SuspendUserModal } from "@/components/portal/modals/AccountModals";
import { DataState } from "@/components/portal/ui/DataState";
import { Badge, Crumbs, DANGER, DetailHeader, KeyValues, OUTLINE, PAGE, Panel, Stat, SUCCESS } from "@/components/portal/ui/DetailKit";
import { downloadCsv } from "@/lib/csv";
import { ORGANIZER_USERS } from "@/lib/organizer";
import { displayId, type Person } from "@/lib/portal/peopleAdapters";
import { isNotFound, useAdminUser } from "@/lib/portal/peopleQueries";
import { useCurrentUser } from "@/lib/session";

const count = (value: number | null) => (value === null ? "—" : value.toLocaleString("en-US"));

function exportUser(u: Person) {
  downloadCsv(`tixoza-user-${u.id}.csv`, [
    ["User ID", "Name", "Email", "Phone", "City", "Registered", "Bookings", "GMV", "Status"],
    [u.id, u.name, u.email, u.phone, u.city, u.registeredDate, u.bookings ?? "", u.gmv ?? "", u.status],
  ]);
  toast.success("Exported 1 row");
}

function Unavailable({ children }: { children: React.ReactNode }) {
  return <p className="px-5 py-8 text-center text-[13px] text-[#6C6C6C]">{children}</p>;
}

export function UserDetailView({ id }: { id: string }) {
  const query = useAdminUser(id);
  const meId = String(useCurrentUser().data?.id ?? "");
  const [modal, setModal] = useState<"suspend" | "reactivate" | "reset" | null>(null);
  if (isNotFound(query.error)) notFound();

  const user = query.data;
  if (!user) {
    return (
      <div className={PAGE}>
        <Crumbs items={[{ label: "Platform" }, { label: "Users", href: ORGANIZER_USERS }, { label: "User" }]} />
        <DataState query={query}>{null}</DataState>
      </div>
    );
  }

  const suspended = user.status === "suspended";
  const emailStatus = user.emailVerified === null ? "—" : user.emailVerified ? "Email verified" : "Email not verified";

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Users", href: ORGANIZER_USERS }, { label: user.name }]} />
      <DetailHeader title={user.name} subtitle={`${displayId("USR", user.id)} • Registered ${[user.registeredDate, user.registeredTime].filter(Boolean).join(", ")}`}>
        <button type="button" onClick={() => setModal("reset")} className={OUTLINE}>
          Reset Password
        </button>
        <button type="button" onClick={() => exportUser(user)} className={OUTLINE}>
          <Download className="size-4" /> Export Data
        </button>
        {suspended ? (
          <button type="button" onClick={() => setModal("reactivate")} className={SUCCESS}>
            Reactivate
          </button>
        ) : (
          user.id !== meId && (
            <button type="button" onClick={() => setModal("suspend")} className={DANGER}>
              Suspend User
            </button>
          )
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
          </div>
          <KeyValues
            columns={1}
            items={[
              { label: "Email", value: user.email },
              { label: "Phone", value: user.phone || "—" },
              { label: "City", value: user.city || "—" },
              { label: "Role", value: user.role || "—" },
              { label: "Last Login", value: user.lastLogin },
              { label: "Verification", value: emailStatus },
            ]}
          />
        </section>

        <div className="min-w-0 space-y-4">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="User summary">
            <Stat label="Total Bookings" value={count(user.bookings)} note={user.bookings === null ? "Not in the API yet" : "All time"} tone={user.bookings === null ? "warning" : "success"} />
            <Stat label="Lifetime GMV" value={user.gmv ?? "—"} note={user.gmv ? "All time" : "Not in the API yet"} tone={user.gmv ? "success" : "warning"} />
            <Stat label="Events Attended" value={count(user.eventsAttended)} note={user.eventsAttended === null ? "Not in the API yet" : "Checked-in events"} tone={user.eventsAttended === null ? "warning" : "success"} />
          </section>

          <Panel title="Booking History">
            <Unavailable>A per-user booking list isn&apos;t available from the API yet.</Unavailable>
          </Panel>

          <Panel title="Activity Log">
            <Unavailable>A per-user activity log isn&apos;t available from the API yet.</Unavailable>
          </Panel>
        </div>
      </div>

      {modal === "suspend" && <SuspendUserModal user={user} onClose={() => setModal(null)} />}
      {modal === "reactivate" && <ReactivateModal user={user} onClose={() => setModal(null)} />}
      {modal === "reset" && <PasswordResetModal user={user} onClose={() => setModal(null)} />}
    </div>
  );
}

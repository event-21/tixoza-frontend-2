"use client";

import React, { useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { PasswordResetModal, ReactivateModal, SuspendUserModal } from "@/components/portal/modals/AccountModals";
import { DataState } from "@/components/portal/ui/DataState";
import { SkeletonRows } from "@/components/ui/skeletons";
import { Badge, Crumbs, DANGER, DetailHeader, DetailSkeleton, KeyValues, OUTLINE, PAGE, Panel, Stat, SUCCESS } from "@/components/portal/ui/DetailKit";
import { downloadCsv } from "@/lib/csv";
import { ADMIN_BOOKINGS, ADMIN_USERS } from "@/lib/organizer";
import { orderStatus, toOrderRow } from "@/lib/portal/moneyAdapters";
import { displayId, type Person } from "@/lib/portal/peopleAdapters";
import { isNotFound, useAdminUser, useAdminUserListRow, useAdminUserOrders } from "@/lib/portal/peopleQueries";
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

function BookingHistory({ id }: { id: string }) {
  const orders = useAdminUserOrders(id);
  const rows = (orders.data ?? []).map(toOrderRow).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!rows.length && orders.isPending) return <SkeletonRows rows={4} thumb={false} label="Loading bookings" className="divide-zinc-100" />;
  if (!rows.length) return <Unavailable>{orders.isError ? "Bookings couldn't be loaded." : "No bookings yet."}</Unavailable>;
  return (
    <ul className="divide-y divide-zinc-100">
      {rows.map((o) => {
        const status = orderStatus(o.status);
        return (
          <li key={o.code} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-zinc-900">{o.event}</div>
              <Link href={`${ADMIN_BOOKINGS}/${encodeURIComponent(o.code)}`} className="font-['Roboto_Mono',monospace] text-[11px] text-[#6C6C6C] hover:text-brand-accent">
                {o.code}
              </Link>
              <span className="text-[11px] text-[#6C6C6C]"> • {o.date}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[13px] font-semibold text-zinc-900">{o.amount}</span>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function UserDetailView({ id }: { id: string }) {
  const query = useAdminUser(id);
  // The detail route has no booking totals; the user's list row does.
  const row = useAdminUserListRow(id, query.data?.email ?? "").data;
  const meId = String(useCurrentUser().data?.id ?? "");
  const [modal, setModal] = useState<"suspend" | "reactivate" | "reset" | null>(null);
  if (isNotFound(query.error)) notFound();

  const user = query.data;
  if (!user) {
    return (
      <div className={PAGE}>
        <Crumbs items={[{ label: "Platform" }, { label: "Users", href: ADMIN_USERS }, { label: "User" }]} />
        <DataState query={query} skeleton={<DetailSkeleton />}>{null}</DataState>
      </div>
    );
  }

  const bookings = user.bookings ?? row?.bookings ?? null;
  const gmv = user.gmv ?? row?.gmv ?? null;
  const suspended = user.status === "suspended";
  const emailStatus = user.emailVerified === null ? "—" : user.emailVerified ? "Email verified" : "Email not verified";

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Users", href: ADMIN_USERS }, { label: user.name }]} />
      <DetailHeader title={user.name} subtitle={`${displayId("USR", user.id)} • Registered ${[user.registeredDate, user.registeredTime].filter(Boolean).join(", ")}`}>
        <button type="button" onClick={() => setModal("reset")} className={OUTLINE}>
          Reset Password
        </button>
        <button type="button" onClick={() => exportUser({ ...user, bookings, gmv })} className={OUTLINE}>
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
            <Stat label="Total Bookings" value={count(bookings)} note={bookings === null ? "Not available yet" : "All time"} tone={bookings === null ? "warning" : "success"} />
            <Stat label="Lifetime GMV" value={gmv ?? "—"} note={gmv ? "All time" : "Not available yet"} tone={gmv ? "success" : "warning"} />
            <Stat label="Events Attended" value={count(user.eventsAttended)} note={user.eventsAttended === null ? "Not available yet" : "Checked-in events"} tone={user.eventsAttended === null ? "warning" : "success"} />
          </section>

          <Panel title="Booking History">
            <BookingHistory id={user.id} />
          </Panel>

          <Panel title="Activity Log">
            <Unavailable>A per-user activity log isn&apos;t available yet.</Unavailable>
          </Panel>
        </div>
      </div>

      {modal === "suspend" && <SuspendUserModal user={user} onClose={() => setModal(null)} />}
      {modal === "reactivate" && <ReactivateModal user={user} onClose={() => setModal(null)} />}
      {modal === "reset" && <PasswordResetModal user={user} onClose={() => setModal(null)} />}
    </div>
  );
}

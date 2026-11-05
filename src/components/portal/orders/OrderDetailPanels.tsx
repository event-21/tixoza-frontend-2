"use client";

import React from "react";
import { notFound } from "next/navigation";
import { Badge, KeyValues, Panel, PAGE } from "@/components/portal/ui/DetailKit";
import { DataState } from "@/components/portal/ui/DataState";
import { ApiError } from "@/lib/api/client";
import { orderStatus, shortId, toOrderView, type OrderView } from "@/lib/portal/moneyAdapters";
import { useAdminOrder, useOrganizerOrder } from "@/lib/portal/moneyQueries";
import { usePortalRole } from "@/lib/session";

const DOT: Record<OrderView["timeline"][number]["tone"], string> = { neutral: "bg-zinc-500", success: "bg-emerald-700", warning: "bg-amber-700", danger: "bg-rose-600" };

/** Loads an order through the family that matches the role and hands it over adapted. */
export function OrderLoader({ code, children }: { code: string; children: (order: OrderView, admin: boolean) => React.ReactNode }) {
  const admin = usePortalRole() === "admin";
  const adminOrder = useAdminOrder(code, admin);
  const organizerOrder = useOrganizerOrder(code, !admin);
  const query = admin ? adminOrder : organizerOrder;
  if (query.error instanceof ApiError && query.error.status === 404) notFound();
  return (
    <div className={PAGE}>
      <DataState query={query}>{query.data && children(toOrderView(query.data), admin)}</DataState>
    </div>
  );
}

const TICKET_TONE = { active: "success", used: "info", voided: "danger" } as const;

/** Tickets, payment breakdown, timeline and the customer, payment and event cards shared by Transaction and Booking Details. */
export function OrderDetailPanels({ order, timelineTitle, customerTitle }: { order: OrderView; timelineTitle: string; customerTitle: string }) {
  const status = orderStatus(order.status);
  // Organizer order details carry no per-ticket status, only the check-in flag.
  const showStatus = order.tickets.some((t) => t.status);
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <Panel title="Tickets">
          {order.tickets.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-[13px]">
                <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-semibold">Ticket</th>
                    <th className="py-2.5 text-left font-semibold">Ticket ID</th>
                    {showStatus && <th className="w-[110px] py-2.5 text-left font-semibold">Status</th>}
                    <th className="w-[170px] py-2.5 text-left font-semibold">Check-in</th>
                  </tr>
                </thead>
                <tbody>
                  {order.tickets.map((t) => (
                    <tr key={t.id} className="border-t border-zinc-100">
                      <td className="px-5 py-3 font-medium text-zinc-900">{t.name}</td>
                      <td className="font-['Roboto_Mono',monospace] text-xs">{shortId(t.uuid)}</td>
                      {showStatus && <td>{t.status ? <Badge tone={TICKET_TONE[t.status as keyof typeof TICKET_TONE] ?? "neutral"}>{t.status}</Badge> : "—"}</td>}
                      <td className="text-xs">{t.checkedIn ? "Checked in" : "Not checked in"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-zinc-200 bg-zinc-50">
                    <th scope="row" colSpan={showStatus ? 3 : 2} className="px-5 py-3.5 text-left font-semibold text-zinc-900">
                      Total paid
                    </th>
                    <td className="pr-5 text-base font-bold text-zinc-900">{order.amount}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <p className="px-5 py-8 text-center text-sm text-[#6C6C6C]">Tickets are issued once the order is paid.</p>
          )}
        </Panel>
        <Panel title={timelineTitle}>
          <ol className="space-y-3.5 p-5">
            {order.timeline.map((t, i) => (
              <li key={`${t.label}-${i}`} className="flex items-center justify-between gap-4 text-[13px]">
                <span className="flex items-center gap-3 font-medium text-zinc-900">
                  <span className={`size-2 shrink-0 rounded-full ${DOT[t.tone]}`} /> {t.label}
                </span>
                <span className="shrink-0 text-xs text-[#6C6C6C]">{t.time}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title={customerTitle}>
          <KeyValues
            columns={1}
            items={[
              { label: "Name", value: order.buyer || "—" },
              { label: "Email", value: order.email || "—" },
              ...(order.phone ? [{ label: "Phone", value: order.phone }] : []),
            ]}
          />
        </Panel>
        <Panel title="Payment">
          <KeyValues
            items={[
              { label: "Payment ID", value: order.paymentId || "—" },
              { label: "Status", node: <Badge tone={status.tone}>{status.label}</Badge> },
            ]}
          />
          {order.breakdown.length > 0 ? (
            <dl className="space-y-2 border-t border-zinc-100 px-5 py-4 text-[13px]">
              {order.breakdown.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4">
                  <dt className={row.strong ? "font-semibold text-zinc-900" : "text-[#6C6C6C]"}>{row.label}</dt>
                  <dd className={row.strong ? "font-bold text-zinc-900" : "font-medium text-zinc-900"}>{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="border-t border-zinc-100 px-5 py-4 text-[13px] text-[#6C6C6C]">No payment breakdown for this order.</p>
          )}
        </Panel>
        <Panel title="Event & Organizer">
          <KeyValues
            columns={1}
            items={[
              { label: "Event", value: order.event },
              { label: "Date", value: order.eventDate },
              ...(order.venue ? [{ label: "Venue", value: order.venue }] : []),
              { label: "Organizer", value: order.organizer },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}

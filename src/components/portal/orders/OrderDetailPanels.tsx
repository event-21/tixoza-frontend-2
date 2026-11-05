import React from "react";
import Link from "next/link";
import { Badge, KeyValues, Panel } from "@/components/portal/ui/DetailKit";
import type { OrderDetail, TimelineEntry } from "@/data/organizerDetails";
import { ORGANIZER_USERS } from "@/lib/organizer";

const DOT: Record<TimelineEntry["tone"], string> = { neutral: "bg-zinc-500", success: "bg-emerald-700", warning: "bg-amber-700", danger: "bg-rose-600" };

/** Line items, timeline and the customer, payment and event cards shared by Transaction and Booking Details. */
export function OrderDetailPanels({ order, timelineTitle, customerTitle, profileLabel, paymentStatus }: { order: OrderDetail; timelineTitle: string; customerTitle: string; profileLabel: string; paymentStatus: React.ReactNode }) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_400px] lg:items-start">
      <div className="min-w-0 space-y-4">
        <Panel title="Line Items">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13px]">
              <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                <tr>
                  <th className="px-5 py-2.5 text-left font-semibold">Item</th>
                  <th className="w-[70px] py-2.5 text-left font-semibold">Qty</th>
                  <th className="w-[110px] py-2.5 text-left font-semibold">Unit Price</th>
                  <th className="w-[110px] py-2.5 text-left font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((line) => (
                  <tr key={line.item} className="border-t border-zinc-100">
                    <td className="px-5 py-3">
                      <div className="font-medium text-zinc-900">{line.item}</div>
                      {line.note && <div className="text-[11px] text-[#6C6C6C]">{line.note}</div>}
                    </td>
                    <td>{line.qty}</td>
                    <td>{line.unit}</td>
                    <td>{line.total}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-zinc-200 bg-zinc-50">
                  <th scope="row" colSpan={3} className="px-5 py-3.5 text-left font-semibold text-zinc-900">
                    Total paid
                  </th>
                  <td className="pr-5 text-base font-bold text-zinc-900">{order.amount}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Panel>
        <Panel title={timelineTitle}>
          <ol className="space-y-3.5 p-5">
            {order.timeline.map((t) => (
              <li key={t.label} className="flex items-center justify-between gap-4 text-[13px]">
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
              { label: "Name", value: order.customer.name },
              ...(order.customer.userId ? [{ label: "User ID", value: order.customer.userId }] : []),
              { label: "Email", value: order.customer.email },
              { label: "Phone", value: order.customer.phone },
            ]}
          />
          {order.customer.userId && (
            <Link href={`${ORGANIZER_USERS}/${order.customer.userId}`} className="block px-5 pb-4 text-xs font-medium text-brand-accent hover:underline">
              {profileLabel} →
            </Link>
          )}
        </Panel>
        <Panel title="Payment">
          <KeyValues
            items={[
              { label: "Gateway", value: order.payment.gateway },
              { label: "Method", value: order.payment.method },
              { label: "Gateway Ref", value: order.payment.reference },
              { label: "Status", node: paymentStatus },
            ]}
          />
        </Panel>
        <Panel title="Event & Organizer">
          <KeyValues
            columns={1}
            items={[
              { label: "Event", value: order.event.name },
              { label: "Date", value: order.event.date },
              { label: "Organizer", value: order.event.organizer },
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}

export { Badge };

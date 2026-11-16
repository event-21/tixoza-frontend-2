"use client";

// Modal 21, Order Details. Self-contained: give it an order code and it fetches the order itself, so the dashboard's
// Orders tab and the event's Orders tab open the same thing.
import React from "react";
import QRCode from "react-qr-code";
import { CalendarDays, FileText, IndianRupee, Mail, QrCode, Ticket, User } from "lucide-react";
import type { OrganizerOrderDetail } from "@/lib/api/organizers";
import { useOrderDetail } from "@/lib/organizer-flow/dashboard";
import { pickNumber, pickText } from "@/lib/portal/moneyAdapters";
import { buttonClass, cx, ErrorState, Skeleton, StatusBadge, type BadgeTone } from "../ui/kit";
import { Modal } from "../ui/modal";
import { formatDate, formatINR, formatTime } from "../ui/format";

/** The header badge says "Confirmed" for a paid order, as in the design. */
const HEADER_STATUS: Record<string, [string, BadgeTone]> = {
  paid: ["Confirmed", "green"],
  refunded: ["Refunded", "purple"],
};

function Section({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-[18px] first:mt-0">
      <h3 className="mb-3 flex items-center gap-2.5 text-[15px] font-bold leading-5 text-[#4A1A28]">
        <Icon className="size-[18px] text-brand-accent" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Tile({ label, value, accent, className }: { label: string; value: React.ReactNode; accent?: boolean; className?: string }) {
  return (
    <div className={cx("min-w-0 rounded-xl border border-line bg-[#FDF9F9] px-3 py-[7px]", className)}>
      <div className="text-xs leading-5 text-body">{label}</div>
      <div className={cx("break-words text-[15px] font-semibold leading-6", accent ? "text-brand-accent" : "text-ink")}>{value || "—"}</div>
    </div>
  );
}

const shortEventId = (id: string) => (id ? `EVT-${/^\d+$/.test(id) ? id.padStart(5, "0") : id.replace(/-/g, "").slice(0, 8).toUpperCase()}` : "");

function Body({ order }: { order: OrganizerOrderDetail }) {
  const event = order.event;
  const eventTitle = pickText(order, "event_title", "event.title");
  const start = pickText(event, "start_at");
  const end = pickText(event, "end_at");
  const pay = order.payment_breakdown;
  const tickets = order.tickets ?? [];
  const groups = Object.entries(
    tickets.reduce<Record<string, number>>((acc, t) => {
      const name = t.ticket_name || t.ticket_type || "Ticket";
      acc[name] = (acc[name] ?? 0) + 1;
      return acc;
    }, {}),
  );
  const discount = pickNumber(pay, "promo_discount");

  return (
    <>
      <Section icon={User} title="Buyer Information">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] font-semibold text-ink">
          <span className="flex min-w-0 items-center gap-2">
            <User className="size-4 shrink-0 text-body" aria-hidden="true" />
            {order.buyer_name || "—"}
          </span>
          {order.buyer_email && (
            <span className="flex min-w-0 items-center gap-2 break-all">
              <Mail className="size-4 shrink-0 text-body" aria-hidden="true" />
              {order.buyer_email}
            </span>
          )}
        </div>
      </Section>

      <Section icon={FileText} title="Order Summary">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Tile label="Order ID" value={order.order_code} />
          <Tile label="Quantity" value={order.quantity ?? (tickets.length || "—")} />
          <Tile label="Total Amount" value={formatINR(order.total_amount)} accent />
          <Tile label="Booked At" value={order.created_at ? `${formatDate(order.created_at)} · ${formatTime(order.created_at)}` : "—"} />
          <Tile label="Payment ID" value={order.payment_id} className="sm:col-span-2" />
        </div>
      </Section>

      <Section icon={CalendarDays} title="Event Details">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Tile label="Event Title" value={eventTitle} />
          <Tile label="Event ID" value={shortEventId(pickText(event, "id"))} />
          <Tile label="Event Date" value={start ? formatDate(start) : "—"} />
          <Tile label="Event Time" value={start ? (end ? `${formatTime(start)} – ${formatTime(end)}` : formatTime(start)) : "—"} />
        </div>
      </Section>

      <Section icon={IndianRupee} title="Payment Breakdown">
        <div className="rounded-xl border border-line bg-[#FDF9F9] px-4 py-3 text-sm">
          {pay ? (
            <>
              <dl className="space-y-1.5">
                <Row label="Gross Amount" value={formatINR(pay.gross_amount)} />
                {pay.convenience_fee !== undefined && <Row label="Convenience Fee" value={formatINR(pay.convenience_fee)} />}
                {pay.promo_discount !== undefined && <Row label="Promo Discount" value={discount === null ? "—" : `– ${formatINR(Math.abs(discount))}`} />}
              </dl>
              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 font-bold">
                <span className="text-ink">Total Amount Paid</span>
                <span className="text-brand-accent">{formatINR(pay.total_paid_by_buyer)}</span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-3 font-bold">
              <span className="text-ink">Total Amount</span>
              <span className="text-brand-accent">{formatINR(order.total_amount)}</span>
            </div>
          )}
        </div>
      </Section>

      <Section icon={Ticket} title="Tickets">
        {groups.length ? (
          <ul className="space-y-2">
            {groups.map(([name, n]) => (
              <li key={name} className="flex items-center justify-between rounded-xl border border-line bg-[#FDF9F9] px-4 py-3 text-sm font-semibold text-ink">
                <span>
                  {name} × {n}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-body">No tickets were issued for this order.</p>
        )}
      </Section>

      {tickets.length > 0 && (
        <Section icon={QrCode} title="QR Code & Entry Status">
          <ul className="space-y-2.5">
            {tickets.map((t) => (
              <li key={t.id || t.uuid} className="flex flex-col gap-4 rounded-xl border border-line bg-[#FDF9F9] p-4 sm:flex-row sm:items-center">
                <div className="w-fit rounded-lg border border-line bg-white p-2">
                  <QRCode value={t.uuid} size={96} level="M" aria-label={`QR code for ticket ${t.uuid}`} />
                </div>
                <div className="min-w-0 space-y-2 text-sm">
                  <div>
                    <div className="text-xs text-body">Ticket UID</div>
                    <div className="break-all font-mono text-[13px] font-semibold text-ink">{t.uuid}</div>
                  </div>
                  <div>
                    <div className="text-xs text-body">Entry Status</div>
                    <div className="mt-1">
                      {t.checked_in ? (
                        <StatusBadge label={t.checked_in_at ? `Scanned · ${formatDate(t.checked_in_at)}, ${formatTime(t.checked_in_at)}` : "Scanned"} tone="green" />
                      ) : (
                        <StatusBadge label="Not Scanned" tone="amber" />
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-xs text-body">Each QR code is valid for single entry only</p>
        </Section>
      )}
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 leading-6">
      <dt className="text-body">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}

function LoadingBody() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton className="h-5 w-48" />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[58px] w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

export function OrderDetailsModal({ orderCode, onClose }: { orderCode: string; onClose: () => void }) {
  const query = useOrderDetail(orderCode);
  const status = query.data?.status ?? "";
  const known = HEADER_STATUS[status.toLowerCase()];

  return (
    <Modal
      title="Order Details"
      subtitle={orderCode}
      icon={Ticket}
      tone="pink"
      width={640}
      onClose={onClose}
      headerAside={status ? <StatusBadge status={status} label={known?.[0]} tone={known?.[1]} className="h-[26px] px-3 text-[13px]" /> : undefined}
      footer={
        <button type="button" onClick={onClose} className={buttonClass("solid", "md", "w-full")}>
          Close
        </button>
      }
    >
      {/* The body scrolls inside the dialog so the header and Close stay in view. */}
      <div className="-mx-6 -my-5 max-h-[min(640px,calc(100dvh-230px))] overflow-y-auto px-6 py-5">
        {query.isPending ? <LoadingBody /> : query.isError ? <ErrorState error={query.error} onRetry={() => void query.refetch()} /> : <Body order={query.data} />}
      </div>
    </Modal>
  );
}

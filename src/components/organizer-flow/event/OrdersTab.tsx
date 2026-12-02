"use client";

// Event Detail → Orders (design 10): this event's orders with search, status and date filters, per-order View /
// Cancel / Refund, and the event-wide Cancel Event and Bulk Refund actions.
import React, { useMemo, useState } from "react";
import { CalendarDays, Eye, Receipt, RotateCcw, Search, X } from "lucide-react";
import { Button, Card, cx, EmptyState, StatusBadge } from "@/components/organizer-flow/ui/kit";
import { controlClass, Input, Select } from "@/components/organizer-flow/ui/form";
import { DataTable, Pagination, usePage, type Column } from "@/components/organizer-flow/ui/table";
import { formatCount, formatDate, formatINR } from "@/components/organizer-flow/ui/format";
import { BulkRefundModal } from "@/components/organizer-flow/modals/BulkRefundModal";
import { CancelEventModal } from "@/components/organizer-flow/modals/CancelEventModal";
import { CancelOrderModal } from "@/components/organizer-flow/modals/CancelOrderModal";
import { OrderDetailsModal } from "@/components/organizer-flow/modals/OrderDetailsModal";
import { RefundOrderModal } from "@/components/organizer-flow/modals/RefundOrderModal";
import type { OrganizerOrder } from "@/lib/api/organizers";
import { istDay, isCancellable, isPaid, toAmount, type EventDetailData, type useEventOrders } from "@/lib/organizer-flow/event";

const PAGE_SIZE = 10;

const STATUSES = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refund_pending", label: "Refund Pending" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

/** Phones: the three share the card width evenly; from md they sit inline in the table row. */
const ACTION = "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg px-3 md:h-8 md:w-auto text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer";

type Dialog = { kind: "view" | "refund" | "cancel"; order: OrganizerOrder } | { kind: "bulk" | "cancelEvent" } | null;

export function OrdersTab({ event, meta, orders }: { event: EventDetailData; meta: string; orders: ReturnType<typeof useEventOrders> }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.rows
      .filter((o) => !q || o.order_code.toLowerCase().includes(q) || (o.buyer_name ?? "").toLowerCase().includes(q))
      .filter((o) => !status || o.status?.toLowerCase() === status)
      .filter((o) => !date || istDay(o.created_at) === date)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  }, [orders.rows, search, status, date]);
  const shown = usePage(filtered, PAGE_SIZE, page);

  const paid = orders.rows.filter(isPaid);
  const paidTotal = paid.reduce((s, o) => s + (toAmount(o.total_amount) ?? 0), 0);
  const cancelled = event.status === "cancelled";

  const filter = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setPage(1);
  };

  const columns: Column<OrganizerOrder>[] = [
    { key: "code", header: "Order Code", cell: (o) => <span className="whitespace-nowrap text-[13px] font-semibold text-brand-accent">{o.order_code}</span> },
    { key: "buyer", header: "Buyer Name", cell: (o) => o.buyer_name || "—" },
    { key: "qty", header: "Qty", cell: (o) => formatCount(o.quantity) },
    { key: "total", header: "Total Amount", cell: (o) => <span className="font-semibold">{formatINR(o.total_amount)}</span> },
    { key: "status", header: "Status", cell: (o) => (o.status?.toLowerCase() === "refunded" ? <StatusBadge label="Refunded" tone="purple" /> : <StatusBadge status={o.status || "pending"} />) },
    { key: "created", header: "Created At", cell: (o) => <span className="text-body">{formatDate(o.created_at)}</span> },
    {
      key: "actions",
      header: "Actions",
      cell: (o) => (
        <span className="grid w-full grid-cols-3 gap-2 md:flex md:w-auto md:items-center">
          <button type="button" onClick={() => setDialog({ kind: "view", order: o })} className={cx(ACTION, "bg-blush text-brand-accent hover:bg-blush-strong")}>
            <Eye className="size-3.5" aria-hidden="true" />
            View
          </button>
          <span className="flex" title={isCancellable(o) ? undefined : "Only unpaid or free orders can be cancelled. Refund paid orders instead."}>
            <button type="button" onClick={() => setDialog({ kind: "cancel", order: o })} disabled={!isCancellable(o)} className={cx(ACTION, "bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]")}>
              Cancel
            </button>
          </span>
          <span className="flex" title={isPaid(o) ? undefined : "Only paid orders can be refunded."}>
            <button type="button" onClick={() => setDialog({ kind: "refund", order: o })} disabled={!isPaid(o)} className={cx(ACTION, "bg-[#FFFBEB] text-[#D97706] hover:bg-[#FEF3C7]")}>
              Refund
            </button>
          </span>
        </span>
      ),
    },
  ];

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <label className={controlClass(false, "flex h-11 w-full items-center gap-2 px-3.5 focus-within:border-brand-accent sm:w-[300px]")}>
          <Search className="size-4 shrink-0 text-hint" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => filter(setSearch)(e.target.value)}
            placeholder="Search orders…"
            aria-label="Search orders"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-hint"
          />
        </label>
        <Select aria-label="Status" options={STATUSES} placeholder="All Statuses" value={status} onChange={(e) => filter(setStatus)(e.target.value)} className="w-[calc(50%-6px)] sm:w-[170px]" />
        {/* iOS draws an empty date input blank and full-width, so it gets an explicit width, an icon and an "All dates" label. */}
        <span className="relative block w-[calc(50%-6px)] sm:w-[170px]">
          <Input
            type="date"
            aria-label="Order date"
            value={date}
            onChange={(e) => filter(setDate)(e.target.value)}
            className={cx(
              "min-w-0 appearance-none pl-10 text-left [&::-webkit-date-and-time-value]:text-left",
              // Chrome's own calendar icon: invisible but stretched over the field, so a tap anywhere opens the picker.
              "cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0",
              !date && "text-transparent [&::-webkit-datetime-edit]:text-transparent",
            )}
          />
          <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-hint" aria-hidden="true" />
          {!date && <span className="pointer-events-none absolute left-10 top-1/2 -translate-y-1/2 text-sm text-hint">All dates</span>}
        </span>
        <div className="grid w-full grid-cols-2 gap-3 sm:ml-auto sm:flex sm:w-auto">
          <Button variant="danger" onClick={() => setDialog({ kind: "cancelEvent" })} disabled={cancelled} title={cancelled ? "This event is already cancelled." : undefined} className="h-11 px-3 sm:h-10 sm:px-5">
            <X className="size-4" aria-hidden="true" />
            Cancel Event
          </Button>
          <Button
            variant="amber"
            onClick={() => setDialog({ kind: "bulk" })}
            disabled={!paid.length}
            title={!paid.length ? (orders.isPending ? "Loading orders…" : "There are no paid orders to refund.") : undefined}
            className="h-11 px-3 sm:h-10 sm:px-5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Bulk Refund
          </Button>
        </div>
      </div>

      <div className="mt-5">
        <DataTable
          caption={`Orders for ${event.name}`}
          head="soft"
          columns={columns}
          rows={shown.slice}
          rowKey={(o) => o.order_code}
          loading={orders.isPending}
          error={orders.error}
          onRetry={() => orders.refetch()}
          minWidth={1000}
          empty={
            <EmptyState
              icon={Receipt}
              title={orders.rows.length ? "No matching orders" : "No orders yet"}
              text={orders.rows.length ? "Try a different search, status or date." : "Orders for this event will appear here once tickets are booked."}
            />
          }
        />
      </div>
      <Pagination from={shown.from} to={shown.to} total={shown.total} noun="orders" page={shown.current} pages={shown.pages} onPage={setPage} />

      {dialog?.kind === "view" && <OrderDetailsModal orderCode={dialog.order.order_code} onClose={() => setDialog(null)} />}
      {dialog?.kind === "cancel" && <CancelOrderModal orderCode={dialog.order.order_code} quantity={dialog.order.quantity ?? null} onClose={() => setDialog(null)} />}
      {dialog?.kind === "refund" && <RefundOrderModal orderCode={dialog.order.order_code} amount={dialog.order.total_amount} buyer={dialog.order.buyer_name ?? ""} onClose={() => setDialog(null)} />}
      {dialog?.kind === "bulk" && <BulkRefundModal eventId={event.id} paidCount={paid.length} paidTotal={paidTotal} onClose={() => setDialog(null)} />}
      {dialog?.kind === "cancelEvent" && <CancelEventModal eventId={event.id} title={event.name} meta={meta} image={event.image} onClose={() => setDialog(null)} />}
    </Card>
  );
}

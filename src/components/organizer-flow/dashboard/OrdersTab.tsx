"use client";

// Screen 03: every order across the organizer's events. Search and status go to the server (search also matches buyer
// email, which list rows don't carry); the event filter matches the row's event title, since rows have no event id.
import React, { useEffect, useMemo, useState } from "react";
import { Eye, ReceiptText } from "lucide-react";
import type { OrganizerOrder } from "@/lib/api/organizers";
import { ORDER_FILTERS, useAllOrders, useMyEvents } from "@/lib/organizer-flow/dashboard";
import { Card, EmptyState, StatusBadge, type BadgeTone } from "../ui/kit";
import { DataTable, Pagination, usePage, type Column } from "../ui/table";
import { Select } from "../ui/form";
import { formatCount, formatDate, formatINR } from "../ui/format";
import { OrderDetailsModal } from "../modals/OrderDetailsModal";
import { ToolbarSearch } from "./parts";

const PAGE_SIZE = 7;
/** The design draws "Refunded" in purple. */
const TONE: Record<string, BadgeTone> = { refunded: "purple" };

function useDebounced<T>(value: T, ms = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function OrdersTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [event, setEvent] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const term = useDebounced(search.trim());
  const orders = useAllOrders({ search: term, status });
  const events = useMyEvents();

  const eventOptions = useMemo(() => {
    const titles = new Set<string>();
    for (const e of events.data ?? []) if (e.title) titles.add(e.title);
    for (const o of orders.data ?? []) if (o.event_title) titles.add(o.event_title);
    return [...titles].sort((a, b) => a.localeCompare(b)).map((t) => ({ value: t, label: t }));
  }, [events.data, orders.data]);

  const rows = useMemo(
    () => [...(orders.data ?? [])].filter((o) => !event || o.event_title === event).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [orders.data, event],
  );
  const view = usePage(rows, PAGE_SIZE, page);
  const filtered = !!(term || status || event);

  const columns: Column<OrganizerOrder>[] = [
    { key: "code", header: "Order Code", className: "w-[190px]", cell: (o) => <span className="whitespace-nowrap font-semibold text-brand-accent">{o.order_code}</span> },
    { key: "buyer", header: "Buyer Name", className: "w-[150px]", cell: (o) => o.buyer_name || "—" },
    { key: "event", header: "Event", className: "w-[240px]", cell: (o) => o.event_title || "—" },
    { key: "qty", header: "Qty", className: "w-[60px]", cell: (o) => formatCount(o.quantity ?? null) },
    { key: "total", header: "Total Amount", className: "w-[130px]", cell: (o) => <span className="font-semibold">{formatINR(o.total_amount)}</span> },
    { key: "status", header: "Status", className: "w-[150px]", cell: (o) => (o.status ? <StatusBadge status={o.status} tone={TONE[o.status]} /> : "—") },
    { key: "created", header: "Created At", className: "w-[130px]", cell: (o) => <span className="whitespace-nowrap text-body">{formatDate(o.created_at)}</span> },
    {
      key: "actions",
      header: "Actions",
      cell: (o) => (
        <button
          type="button"
          onClick={() => setOpen(o.order_code)}
          aria-label={`View order ${o.order_code}`}
          className="-my-1 inline-flex h-8 items-center gap-1.5 rounded-lg bg-blush px-3 text-[13px] font-semibold text-brand-accent transition-colors hover:bg-blush-strong cursor-pointer"
        >
          <Eye className="size-4" aria-hidden="true" />
          View
        </button>
      ),
    },
  ];

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <ToolbarSearch
          aria-label="Search orders"
          placeholder="Search by buyer name, email, or order code…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="w-full sm:w-[420px]"
        />
        <Select
          aria-label="Filter by status"
          placeholder="All Statuses"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          options={ORDER_FILTERS}
          className="w-full sm:w-[200px]"
        />
        <Select
          aria-label="Filter by event"
          placeholder="All Events"
          value={event}
          onChange={(e) => {
            setEvent(e.target.value);
            setPage(1);
          }}
          options={eventOptions}
          className="w-full sm:w-[240px]"
        />
      </div>

      <div className="mt-5">
        <DataTable
          caption="Orders across your events"
          head="soft"
          columns={columns}
          rows={view.slice}
          rowKey={(o) => o.order_code}
          loading={orders.isPending}
          error={orders.error}
          onRetry={() => void orders.refetch()}
          minWidth={1100}
          empty={
            filtered ? (
              <p className="px-6 py-14 text-center text-sm text-body">No orders match these filters.</p>
            ) : (
              <EmptyState icon={ReceiptText} title="No orders yet" text="Orders for your events will appear here as soon as attendees book." />
            )
          }
        />
      </div>
      <Pagination from={view.from} to={view.to} total={view.total} noun={view.total === 1 ? "order" : "orders"} page={view.current} pages={view.pages} onPage={setPage} />

      {open && <OrderDetailsModal orderCode={open} onClose={() => setOpen(null)} />}
    </Card>
  );
}

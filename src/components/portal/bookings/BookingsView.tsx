"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Banknote, CalendarDays, ChevronDown, ChevronRight, Copy, Download, RefreshCcw, RotateCcw, Search, Ticket, Upload } from "lucide-react";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { Pager } from "@/components/portal/finance/Pager";
import { DataState } from "@/components/portal/ui/DataState";
import { ORGANIZER_BOOKINGS } from "@/lib/organizer";
import { count, countBy, dayKey, ORDER_STATUS, orderStatus, plural, toOrderRow, type OrderGroup, type Tone } from "@/lib/portal/moneyAdapters";
import { useAdminOrders, useMoneyRefresh, useOrganizerOrders } from "@/lib/portal/moneyQueries";
import { usePortalRole } from "@/lib/session";
import { AdminTicketsPanel } from "./AdminTicketsPanel";

const GREY = "text-[#6C6C6C]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl bg-white shadow-[0_1px_4px_rgba(19,27,46,0.06)]";
const FILTER = "h-[30px] rounded-lg bg-[#FFF1F2] text-sm";
const COLS = "xl:grid-cols-[minmax(0,160fr)_minmax(0,235fr)_minmax(0,186fr)_minmax(0,172fr)_minmax(0,85fr)_minmax(0,90fr)_minmax(0,150fr)_minmax(0,65fr)]";
const PER_PAGE = 10;

export const STATUS_CLS: Record<Tone, { cls: string; dot: string }> = {
  success: { cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  warning: { cls: "bg-amber-50 text-amber-800", dot: "bg-amber-600" },
  danger: { cls: "bg-rose-50 text-rose-700", dot: "bg-rose-600" },
  info: { cls: "bg-blue-50 text-blue-700", dot: "bg-blue-600" },
  neutral: { cls: "bg-zinc-100 text-zinc-600", dot: "bg-zinc-500" },
};

const TABS: { value: "all" | OrderGroup; label: string }[] = [
  { value: "all", label: "All Bookings" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refund", label: "Refunds" },
];

const DEFAULTS = { search: "", status: "all", event: "all", date: "" };
const STATUS_OPTIONS = [{ value: "all", label: "All Statuses" }, ...Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))];

export function BookingsView() {
  const admin = usePortalRole() === "admin";
  const [view, setView] = useState<"bookings" | "tickets">("bookings");
  const [tab, setTab] = useState<"all" | OrderGroup>("all");
  const [filters, setFilters] = useState(DEFAULTS);
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const refresh = useMoneyRefresh();
  const search = useDeferredValue(filters.search.trim());
  const status = filters.status === "all" ? undefined : filters.status;
  const event = filters.event === "all" ? undefined : filters.event;

  // Every server filter is also applied below: admin dates are ranges, and the live schema doesn't list the organizer's
  // status and date filters that the export documents, so a backend that ignores them still shows the right rows.
  const adminAll = useAdminOrders(admin);
  const organizerAll = useOrganizerOrders(!admin);
  const adminRows = useAdminOrders(admin, { search: search || undefined, status, event_id: event, created_after: filters.date || undefined });
  const organizerRows = useOrganizerOrders(!admin, { search: search || undefined, status, created_at__date: filters.date || undefined });
  const summaryQuery = admin ? adminAll : organizerAll;
  const listQuery = admin ? adminRows : organizerRows;

  const all = useMemo(() => (summaryQuery.data ?? []).map(toOrderRow), [summaryQuery.data]);
  const matched = useMemo(() => (listQuery.data ?? []).map(toOrderRow), [listQuery.data]);
  const rows = useMemo(
    () => matched.filter((o) => (tab === "all" || orderStatus(o.status).group === tab) && (!status || o.status === status) && (!event || o.eventKey === event) && (!filters.date || o.day === filters.date)),
    [matched, tab, status, event, filters.date],
  );

  const groups = countBy(all, (o) => orderStatus(o.status).group);
  const events = useMemo(() => [...new Map(all.filter((o) => o.eventKey).map((o) => [o.eventKey, o.event])).entries()].map(([value, label]) => ({ value, label })), [all]);
  const today = dayKey(new Date().toISOString());
  const newToday = all.filter((o) => o.day === today).length;
  const share = (n: number) => (all.length ? `${((n / all.length) * 100).toFixed(1)}%` : "—");
  const oldestPending = all.filter((o) => orderStatus(o.status).group === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  const cards = [
    { label: "Confirmed", icon: Banknote, value: count(groups.confirmed ?? 0), note: "Paid & e-ticket issued", footLabel: "Confirmation Rate", footValue: share(groups.confirmed ?? 0) },
    { label: "Cancelled", icon: RotateCcw, value: count(groups.cancelled ?? 0), note: "Cancelled or expired", footLabel: "Cancel Ratio", footValue: share(groups.cancelled ?? 0), footAccent: true },
    { label: "Pending", icon: Upload, value: count(groups.pending ?? 0), note: "Awaiting payment", footLabel: "Oldest Pending", footValue: oldestPending?.date ?? "—" },
  ];

  const pages = Math.ceil(rows.length / PER_PAGE);
  const current = Math.min(page, Math.max(pages, 1));
  const visible = rows.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const set = (key: keyof typeof DEFAULTS, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast(`Copied ${id}`);
    } catch {
      toast("Couldn't copy the ID");
    }
  };

  return (
    <div className="min-h-[calc(100vh-116px)] bg-[#FAF8FF] font-['Roboto',sans-serif]">
      {/* Header */}
      <section className="flex flex-col gap-3 border-b border-[#F1EFF7] bg-white px-4 pb-[23px] pt-[22px] sm:px-6 lg:h-[120px] lg:flex-row lg:items-start lg:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-medium leading-4 text-[#5B4B4F]">
            Platform <ChevronRight className="size-3" />
            <span className="font-semibold text-black">Bookings</span>
          </nav>
          <h1 className="mt-[5px] text-2xl font-bold leading-[30px] tracking-tight text-black">Booking Management</h1>
          <p className={`mt-[5px] text-[13px] leading-[18px] ${GREY}`}>Track every ticket booking, attendee and order status{admin ? " across all events" : " for your events"}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:mt-5">
          <label className={`flex h-[34px] items-center gap-2 rounded-md bg-white px-3.5 text-[13px] font-medium shadow-[0_1px_3px_rgba(19,27,46,0.08)] ${NAVY}`}>
            <CalendarDays className="size-4 text-brand-accent" />
            <span className="sr-only">Booked on</span>
            <input type="date" value={filters.date} onChange={(e) => set("date", e.target.value)} className="bg-transparent text-[13px] outline-none" />
          </label>
          <button type="button" onClick={() => void refresh()} disabled={listQuery.isFetching} aria-label="Refresh" className="grid size-[34px] place-items-center rounded-md bg-white text-[#3F3F46] shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 disabled:opacity-50 cursor-pointer">
            <RefreshCcw className={`size-4 ${listQuery.isFetching ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={() => setExporting(true)} className="flex h-[34px] items-center gap-1.5 rounded-md bg-white px-3.5 text-[13px] font-medium text-brand-accent shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-[#FFF1F2] cursor-pointer">
            <Download className="size-4" /> Export Bookings
          </button>
        </div>
      </section>

      <div className="px-4 pb-[34px] pt-[31px] sm:px-6">
        {/* Summary */}
        <section className={`${CARD} grid grid-cols-1 overflow-hidden lg:h-[199px] lg:grid-cols-[515px_1fr]`} aria-label="Booking summary">
          <div className="bg-[linear-gradient(135deg,#FDFBFF_0%,#FFFFFF_100%)] px-6 py-5 lg:pt-6">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-black">
              <span className="grid size-7 place-items-center rounded-md bg-brand-accent text-white">
                <Ticket className="size-4" />
              </span>
              Total Bookings
            </span>
            <div className="mt-[21px] text-[34px] font-bold leading-10 text-brand-accent">{summaryQuery.data ? count(all.length) : "—"}</div>
            <p className={`mt-0.5 text-[13px] leading-[18px] ${GREY}`}>Orders in every status</p>
            <div className="mt-[31px] flex flex-wrap items-center gap-2 text-[11px] font-medium leading-4">
              <span className={`flex items-center gap-1.5 ${GREY}`}>
                <span className="size-2 rounded-full bg-brand-accent" /> Across {plural(events.length, "event")}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#F4F4F5] border-t border-[#F4F4F5] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:border-l lg:border-t-0">
            {cards.map((c) => (
              <div key={c.label} className="flex flex-col px-6 pb-[23px] pt-6">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-medium uppercase tracking-[0.06em] ${GREY}`}>{c.label}</span>
                  <c.icon className="size-4 text-[#3F3F46]" />
                </div>
                <div className="mt-[11px] text-xl font-bold leading-[26px] text-black">{summaryQuery.data ? c.value : "—"}</div>
                <div className={`mt-1.5 text-[11px] leading-4 ${GREY}`}>{c.note}</div>
                <div className="mt-5 flex items-center justify-between gap-2 text-[11px] leading-4 lg:mt-auto">
                  <span className={GREY}>{c.footLabel}</span>
                  <span className={`text-right font-semibold ${c.footAccent ? "text-brand-accent" : "text-black"}`}>{c.footValue}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Status tabs */}
        <section className={`${CARD} mt-8 flex flex-wrap items-center justify-between gap-3 px-6 py-3.5`} aria-label="Booking status">
          <div role="tablist" aria-label="Booking status" className="flex flex-wrap gap-2">
            {TABS.map((t) => {
              const active = view === "bookings" && tab === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setView("bookings");
                    setTab(t.value);
                    setPage(1);
                  }}
                  className={`flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium cursor-pointer ${active ? "bg-[#FFDADC] text-brand-accent" : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"}`}
                >
                  {t.label}
                  <span className={`rounded-full px-2 text-[11px] font-semibold leading-[18px] ${active ? "bg-brand-accent text-white" : "bg-zinc-100 text-zinc-600"}`}>{count(t.value === "all" ? all.length : (groups[t.value] ?? 0))}</span>
                </button>
              );
            })}
            {admin && (
              <button type="button" role="tab" aria-selected={view === "tickets"} onClick={() => setView("tickets")} className={`flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium cursor-pointer ${view === "tickets" ? "bg-[#FFDADC] text-brand-accent" : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"}`}>
                Tickets
              </button>
            )}
          </div>
          <p className={`text-xs ${GREY}`}>Today: {plural(newToday, "new booking")}</p>
        </section>

        {view === "tickets" ? (
          <AdminTicketsPanel />
        ) : (
          <section className={`${CARD} mt-8 overflow-hidden`} aria-label="All bookings">
            <div className="flex flex-col gap-3 px-6 pt-6 xl:h-[100px] xl:flex-row xl:gap-[46px]">
              <div className="xl:w-[402px] xl:shrink-0">
                <h2 className="text-base font-semibold leading-6 text-black">All Bookings</h2>
                <p className={`text-[13px] leading-[18px] ${GREY}`}>Booking records {admin ? "across every event and organizer" : "for your events"}</p>
              </div>
              <div className="min-w-0 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className={`flex w-full items-center gap-2 px-2.5 sm:w-[260px] ${FILTER}`}>
                    <Search className="size-4 shrink-0 text-[#6C6C6C]" />
                    <span className="sr-only">Search bookings</span>
                    <input value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search booking ID, attendee, event..." className={`min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#6C6C6C] ${NAVY}`} />
                  </label>
                  {(
                    [
                      { key: "status", label: "Status", width: "w-[140px]", options: STATUS_OPTIONS },
                      { key: "event", label: "Event", width: "w-[165px]", options: [{ value: "all", label: "All Events" }, ...events] },
                    ] as const
                  ).map((f) => (
                    <span key={f.key} className={`relative flex items-center ${FILTER} ${f.width}`}>
                      <select aria-label={f.label} value={filters[f.key]} onChange={(e) => set(f.key, e.target.value)} className={`size-full appearance-none rounded-lg bg-transparent pl-3 pr-6 font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}>
                        {f.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-[#6C6C6C]" />
                    </span>
                  ))}
                </div>
                <p className={`mt-2.5 pl-2 text-[11px] font-medium leading-4 ${GREY}`} aria-live="polite">
                  Showing {visible.length} of {plural(rows.length, "booking")}
                </p>
              </div>
            </div>

            <div className={`mt-3 hidden h-[38px] items-center bg-[#FFF1F2] px-4 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} xl:mt-0 xl:grid ${COLS}`}>
              <span>Booking ID</span>
              <span>Event / Attendee</span>
              <span>{admin ? "Organizer" : "Buyer"}</span>
              <span>Booked On</span>
              <span>Amount</span>
              <span>Tickets</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            <DataState query={listQuery}>
              <ul className="mt-3 xl:mt-0">
                {visible.map((b) => {
                  const s = orderStatus(b.status);
                  const tone = STATUS_CLS[s.tone];
                  return (
                    <li key={b.code} className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-[#F4F4F5] p-4 last:border-b-0 sm:grid-cols-4 xl:h-[61px] xl:gap-0 xl:py-0 ${COLS}`}>
                      <span className="col-span-2 flex min-w-0 items-center gap-1.5 sm:col-span-1">
                        <span className="truncate font-['Roboto_Mono',monospace] text-xs font-semibold text-brand-accent">{b.code}</span>
                        <button type="button" onClick={() => copyId(b.code)} aria-label={`Copy ${b.code}`} className="text-[#6C6C6C] hover:text-brand-accent cursor-pointer">
                          <Copy className="size-3" />
                        </button>
                      </span>
                      <div className="col-span-2 min-w-0 sm:col-span-1 xl:pr-3">
                        <div className="truncate text-[13px] font-medium leading-[18px] text-black">{b.event}</div>
                        {admin && <div className={`truncate text-[11px] leading-[14px] ${GREY}`}>Attendee: {b.buyer || b.email || "—"}</div>}
                      </div>
                      <span className={`truncate text-[13px] ${NAVY} xl:pr-3`}>{admin ? b.organizer : b.buyer || "—"}</span>
                      <span className={`text-[13px] ${GREY}`}>{b.date}</span>
                      <span className="text-[13px] font-semibold text-black">{b.amount}</span>
                      <span className={`text-xs font-medium ${GREY}`}>{count(b.quantity)}</span>
                      <span className={`flex h-[18px] w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium ${tone.cls}`}>
                        <span className={`size-1.5 rounded-full ${tone.dot}`} />
                        {s.label}
                      </span>
                      <Link href={`${ORGANIZER_BOOKINGS}/${encodeURIComponent(b.code)}`} className="justify-self-end text-xs font-semibold text-brand-accent hover:underline">
                        View
                      </Link>
                    </li>
                  );
                })}
                {!rows.length && (
                  <li className="px-4 py-14 text-center">
                    <p className={`text-sm font-medium ${NAVY}`}>{all.length ? "No bookings match these filters" : "No bookings yet"}</p>
                    {all.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilters(DEFAULTS);
                          setTab("all");
                          setPage(1);
                        }}
                        className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer"
                      >
                        Clear filters
                      </button>
                    )}
                  </li>
                )}
              </ul>
            </DataState>
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 xl:h-[54px] xl:py-0">
              <p className={`text-[11px] ${GREY}`}>
                Showing {visible.length ? (current - 1) * PER_PAGE + 1 : 0} to {(current - 1) * PER_PAGE + visible.length} of {plural(rows.length, "booking")}
              </p>
              <Pager page={current} pages={pages} onPage={setPage} />
            </div>
          </section>
        )}
      </div>

      {exporting && (
        <ExportDataModal
          filename="tixoza-bookings.csv"
          total={rows.length}
          onClose={() => setExporting(false)}
          rows={[["Booking ID", "Event", "Attendee", "Email", "Organizer", "Booked On", "Amount", "Tickets", "Status"], ...rows.map((b) => [b.code, b.event, b.buyer, b.email, b.organizer, b.date, b.amount, b.quantity ?? "", orderStatus(b.status).label])]}
        />
      )}
    </div>
  );
}

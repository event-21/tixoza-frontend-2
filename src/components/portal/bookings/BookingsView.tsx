"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Banknote, CalendarDays, ChevronDown, ChevronRight, Copy, Download, RefreshCcw, RotateCcw, Search, ShieldCheck, Ticket, TrendingUp, Upload } from "lucide-react";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { BOOKING_SUMMARY as B, BOOKING_TABS, BOOKINGS_PER_PAGE, type BookingStatus } from "@/data/organizerBookings";
import { ORGANIZER_BOOKINGS } from "@/lib/organizer";
import { usePortalStore } from "@/lib/portalStore";

const GREY = "text-[#6C6C6C]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl bg-white shadow-[0_1px_4px_rgba(19,27,46,0.06)]";
const FILTER = "h-[30px] rounded-lg bg-[#FFF1F2] text-sm";
const COLS = "xl:grid-cols-[minmax(0,140fr)_minmax(0,235fr)_minmax(0,186fr)_minmax(0,172fr)_minmax(0,85fr)_minmax(0,167fr)_minmax(0,150fr)_minmax(0,65fr)]";
const CARD_ICON = [Banknote, RotateCcw, Upload];

const STATUS: Record<BookingStatus, { label: string; cls: string; dot: string }> = {
  confirmed: { label: "Confirmed", cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  pending: { label: "Pending Payment", cls: "bg-amber-50 text-amber-800", dot: "bg-amber-600" },
  cancelled: { label: "Cancelled", cls: "bg-rose-50 text-rose-700", dot: "bg-rose-600" },
  checkedin: { label: "Checked-in", cls: "bg-blue-50 text-blue-700", dot: "bg-blue-600" },
};

const DEFAULTS = { search: "", status: "all", event: "all" };

export function BookingsView() {
  const bookings = usePortalStore((s) => s.bookings);
  const [tab, setTab] = useState<"all" | BookingStatus>("all");
  const [filters, setFilters] = useState(DEFAULTS);
  const [exporting, setExporting] = useState(false);
  const set = (key: keyof typeof DEFAULTS, value: string) => setFilters((f) => ({ ...f, [key]: value }));

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return bookings.filter(
      (b) =>
        (tab === "all" || b.status === tab) &&
        (filters.status === "all" || b.status === filters.status) &&
        (filters.event === "all" || b.event === filters.event) &&
        (!q || [b.id, b.attendee, b.event, b.organizer].some((v) => v.toLowerCase().includes(q))),
    );
  }, [bookings, filters, tab]);

  // With the search and dropdowns empty, the sample rows stand for the tab's full count.
  const filtered = filters.search.trim() !== "" || filters.status !== "all" || filters.event !== "all";
  const total = filtered ? rows.length : BOOKING_TABS.find((t) => t.value === tab)!.count;
  const pages = filtered ? 1 : Math.ceil(total / BOOKINGS_PER_PAGE);
  const fmt = (n: number) => n.toLocaleString("en-US");
  const samplePage = () => toast("Only page 1 has sample data", { description: "The other pages load once the admin APIs are connected." });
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
          <p className={`mt-[5px] text-[13px] leading-[18px] ${GREY}`}>Track every ticket booking, attendee and order status across all events.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:mt-5">
          <span className={`flex h-[34px] items-center gap-2 rounded-md bg-white px-3.5 text-[13px] font-medium shadow-[0_1px_3px_rgba(19,27,46,0.08)] ${NAVY}`}>
            <CalendarDays className="size-4 text-brand-accent" /> Last 30 Days <ChevronDown className="size-3.5" />
          </span>
          <button type="button" onClick={() => toast("Bookings are up to date", { description: "Sample data doesn't change until the admin APIs are connected." })} aria-label="Refresh" className="grid size-[34px] place-items-center rounded-md bg-white text-[#3F3F46] shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 cursor-pointer">
            <RefreshCcw className="size-4" />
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
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-black">
                <span className="grid size-7 place-items-center rounded-md bg-brand-accent text-white">
                  <Ticket className="size-4" />
                </span>
                Total Bookings
              </span>
              <span className="flex items-center gap-1 rounded-full bg-[#F0F0FF] px-2 text-[11px] font-semibold leading-[18px] text-brand-accent">
                <TrendingUp className="size-3" /> +{B.growth}%
              </span>
            </div>
            <div className="mt-[21px] text-[34px] font-bold leading-10 text-brand-accent">{fmt(B.total)}</div>
            <p className={`mt-0.5 text-[13px] leading-[18px] ${GREY}`}>{B.note}</p>
            <div className="mt-[31px] flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium leading-4">
              <span className={`flex items-center gap-1.5 ${GREY}`}>
                <span className="size-2 rounded-full bg-brand-accent" /> Across {B.activeEvents} active events
              </span>
              <span className={`font-semibold ${NAVY}`}>Prev. Cycle: {B.prevCycle}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#F4F4F5] border-t border-[#F4F4F5] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:border-l lg:border-t-0">
            {B.cards.map((c, i) => {
              const Icon = CARD_ICON[i]!;
              return (
                <div key={c.label} className="flex flex-col px-6 pb-[23px] pt-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-medium uppercase tracking-[0.06em] ${GREY}`}>{c.label}</span>
                    <Icon className="size-4 text-[#3F3F46]" />
                  </div>
                  <div className="mt-[11px] text-xl font-bold leading-[26px] text-black">{c.value}</div>
                  <div className={`mt-1.5 text-[11px] leading-4 ${GREY}`}>{c.note}</div>
                  <div className="mt-5 flex items-center justify-between gap-2 text-[11px] leading-4 lg:mt-auto">
                    <span className={GREY}>{c.footLabel}</span>
                    <span className={`font-semibold ${c.footAccent ? "text-brand-accent" : "text-black"}`}>{c.footValue}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Status tabs */}
        <section className={`${CARD} mt-8 flex flex-wrap items-center justify-between gap-3 px-6 py-3.5`} aria-label="Booking status">
          <div role="tablist" aria-label="Booking status" className="flex flex-wrap gap-2">
            {BOOKING_TABS.map((t) => {
              const active = tab === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.value)}
                  className={`flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-medium cursor-pointer ${active ? "bg-[#FFDADC] text-brand-accent" : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"}`}
                >
                  {t.label}
                  <span className={`rounded-full px-2 text-[11px] font-semibold leading-[18px] ${active ? "bg-brand-accent text-white" : "bg-zinc-100 text-zinc-600"}`}>{fmt(t.count)}</span>
                </button>
              );
            })}
          </div>
          <p className={`text-xs ${GREY}`}>{B.today}</p>
        </section>

        {/* Bookings */}
        <section className={`${CARD} mt-8 overflow-hidden`} aria-label="All bookings">
          <div className="flex flex-col gap-3 px-6 pt-6 xl:h-[100px] xl:flex-row xl:gap-[46px]">
            <div className="xl:w-[402px] xl:shrink-0">
              <h2 className="text-base font-semibold leading-6 text-black">All Bookings</h2>
              <p className={`text-[13px] leading-[18px] ${GREY}`}>Live booking records across every event and organizer</p>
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
                    { key: "status", label: "Status", width: "w-[120px]", options: [{ value: "all", label: "All Statuses" }, ...(Object.keys(STATUS) as BookingStatus[]).map((s) => ({ value: s, label: STATUS[s].label }))] },
                    { key: "event", label: "Event", width: "w-[165px]", options: [{ value: "all", label: "All Events" }, ...bookings.map((b) => ({ value: b.event, label: b.event }))] },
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
                Showing {rows.length} of {fmt(total)} bookings
              </p>
            </div>
          </div>

          <div className={`mt-3 hidden h-[38px] items-center bg-[#FFF1F2] px-4 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} xl:mt-0 xl:grid ${COLS}`}>
            <span>Booking ID</span>
            <span>Event / Attendee</span>
            <span>Organizer</span>
            <span>Event Date</span>
            <span>Amount</span>
            <span>Tickets</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="mt-3 xl:mt-0">
            {rows.map((b) => {
              const s = STATUS[b.status];
              return (
                <li key={b.id} className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-[#F4F4F5] p-4 last:border-b-0 sm:grid-cols-4 xl:h-[61px] xl:gap-0 xl:py-0 ${COLS}`}>
                  <span className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
                    <span className="font-['Roboto_Mono',monospace] text-xs font-semibold text-brand-accent">{b.id}</span>
                    <button type="button" onClick={() => copyId(b.id)} aria-label={`Copy ${b.id}`} className="text-[#6C6C6C] hover:text-brand-accent cursor-pointer">
                      <Copy className="size-3" />
                    </button>
                  </span>
                  <div className="col-span-2 min-w-0 sm:col-span-1 xl:pr-3">
                    <div className="truncate text-[13px] font-medium leading-[18px] text-black">{b.event}</div>
                    <div className={`text-[11px] leading-[14px] ${GREY}`}>Attendee: {b.attendee}</div>
                  </div>
                  <span className={`truncate text-[13px] ${NAVY} xl:pr-3`}>{b.organizer}</span>
                  <span className={`text-[13px] ${GREY}`}>{b.date}</span>
                  <span className="text-[13px] font-semibold text-black">{b.amount}</span>
                  <span className={`text-xs font-medium ${GREY}`}>{b.tickets}</span>
                  <span className={`flex h-[18px] w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium ${s.cls}`}>
                    <span className={`size-1.5 rounded-full ${s.dot}`} />
                    {s.label}
                  </span>
                  <Link href={`${ORGANIZER_BOOKINGS}/${b.id}`} className="justify-self-end text-xs font-semibold text-brand-accent hover:underline">
                    View
                  </Link>
                </li>
              );
            })}
            {!rows.length && (
              <li className="px-4 py-14 text-center">
                <p className={`text-sm font-medium ${NAVY}`}>No bookings match these filters</p>
                <button
                  type="button"
                  onClick={() => {
                    setFilters(DEFAULTS);
                    setTab("all");
                  }}
                  className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              </li>
            )}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 xl:h-[54px] xl:py-0">
            <p className={`text-[11px] ${GREY}`}>
              Showing {rows.length ? 1 : 0} to {rows.length} of {fmt(total)} bookings
            </p>
            <nav aria-label="Pagination" className={`flex items-center gap-1 text-[11px] font-semibold ${NAVY}`}>
              <button type="button" disabled className="h-[22px] rounded bg-[#FFF1F2] px-2.5 text-[#5B4B4F]">
                Previous
              </button>
              <button type="button" aria-current="page" className="size-7 rounded bg-brand-accent text-white">
                1
              </button>
              {pages > 1 && (
                <>
                  <button type="button" onClick={samplePage} className="size-7 cursor-pointer rounded hover:bg-zinc-50">
                    2
                  </button>
                  <button type="button" onClick={samplePage} className="size-7 cursor-pointer rounded hover:bg-zinc-50">
                    3
                  </button>
                  <span aria-hidden className={GREY}>
                    ...
                  </span>
                  <button type="button" onClick={samplePage} className="h-7 min-w-7 cursor-pointer rounded px-1 hover:bg-zinc-50">
                    {fmt(pages)}
                  </button>
                </>
              )}
              <button type="button" onClick={samplePage} disabled={pages === 1} className={`h-[22px] rounded bg-[#FFF1F2] px-2.5 ${pages === 1 ? "text-[#5B4B4F]" : "cursor-pointer hover:bg-[#FFE4E6]"}`}>
                Next
              </button>
            </nav>
          </div>
        </section>

        {/* Integrity strip */}
        <section className="mt-[34px] flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F4F3FC] px-4 py-3 text-[11px] xl:h-[46px] xl:py-0">
          <p className={`flex items-center gap-2 ${NAVY}`}>
            <ShieldCheck className="size-4 shrink-0 text-brand-accent" />
            <span>
              <b className="font-semibold">Booking Integrity:</b> Every booking is synced with payment gateway status and e-ticket issuance in real time. Cancellations auto-trigger refund workflows.
            </span>
          </p>
          <p className="flex items-center gap-3 font-medium">
            <span className={NAVY}>Last Sync: 2 mins ago</span>
            <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500" /> Live
            </span>
          </p>
        </section>
      </div>

      {exporting && (
        <ExportDataModal
          filename="tixoza-bookings-sample.csv"
          total={total}
          onClose={() => setExporting(false)}
          rows={[["Booking ID", "Event", "Attendee", "Organizer", "Event Date", "Amount", "Tickets", "Status"], ...rows.map((b) => [b.id, b.event, b.attendee, b.organizer, b.date, b.amount, b.tickets, STATUS[b.status].label])]}
        />
      )}
    </div>
  );
}

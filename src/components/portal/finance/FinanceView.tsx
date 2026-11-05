"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Banknote, CalendarDays, ChevronDown, ChevronRight, Copy, CreditCard, Download, Landmark, QrCode, RefreshCcw, RotateCcw, Search, TrendingUp, Upload, Wallet } from "lucide-react";
import {
  FINANCE_SUMMARY as F,
  revenueSeries,
  TRANSACTION_TOTAL,
  TRANSACTIONS_PER_PAGE,
  type FinanceTransaction,
  type PaymentMethod,
  type RevenueView,
  type TransactionStatus,
} from "@/data/organizerFinance";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { ORGANIZER_FINANCE } from "@/lib/organizer";
import { usePortalStore } from "@/lib/portalStore";
import { RevenueChart } from "./RevenueChart";

const GREY = "text-[#6C6C6C]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl bg-white shadow-[0_1px_4px_rgba(19,27,46,0.06)]";
const FILTER = "h-[30px] rounded-lg bg-[#FFF1F2] text-sm";
const COLS = "xl:grid-cols-[minmax(0,140fr)_minmax(0,235fr)_minmax(0,186fr)_minmax(0,172fr)_minmax(0,85fr)_minmax(0,167fr)_minmax(0,150fr)_minmax(0,65fr)]";
const VIEWS: RevenueView[] = ["Daily", "Weekly", "Cumulative"];
const CARD_ICON = [Banknote, RotateCcw, Upload];
const comingSoon = (label: string) => toast(`${label} is coming soon`, { description: "This needs the ledger APIs." });

const DEFAULTS = { search: "", status: "all", method: "all" };

const STATUS: Record<TransactionStatus, { label: string; cls: string; dot: string }> = {
  successful: { label: "Successful", cls: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  pending: { label: "Pending Bank Ack", cls: "bg-amber-50 text-amber-800", dot: "bg-amber-600" },
  refunded: { label: "Refund Processed", cls: "bg-rose-50 text-rose-700", dot: "bg-rose-600" },
};
const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "upi", label: "UPI" },
  { value: "card", label: "Cards" },
  { value: "netbanking", label: "Net Banking" },
];

function FilterSelect({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className: string }) {
  return (
    <span className={`relative flex items-center ${FILTER} ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`size-full appearance-none rounded-lg bg-transparent pl-3 pr-6 font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-[#6C6C6C]" />
    </span>
  );
}

function MethodIcon({ row }: { row: FinanceTransaction }) {
  const Icon = row.method === "card" ? CreditCard : row.qr ? QrCode : Landmark;
  return <Icon className="size-3.5 shrink-0 text-brand-accent" />;
}

export function FinanceView() {
  const transactions = usePortalStore((s) => s.transactions);
  const [exporting, setExporting] = useState(false);
  const [view, setView] = useState<RevenueView>("Daily");
  const [filters, setFilters] = useState(DEFAULTS);
  const points = useMemo(() => revenueSeries(view), [view]);
  const set = (key: keyof typeof DEFAULTS, value: string) => setFilters((f) => ({ ...f, [key]: value }));

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return transactions.filter(
      (t) =>
        (filters.status === "all" || t.status === filters.status) &&
        (filters.method === "all" || t.method === filters.method) &&
        (!q || [t.id, t.orderRef, t.organizer, t.event].some((v) => v.toLowerCase().includes(q))),
    );
  }, [filters, transactions]);

  // Unfiltered, the six rows stand for the whole sample ledger; a filter can only search those six.
  const filtered = filters.search.trim() !== "" || filters.status !== "all" || filters.method !== "all";
  const total = filtered ? rows.length : TRANSACTION_TOTAL;
  const pages = filtered ? 1 : Math.ceil(total / TRANSACTIONS_PER_PAGE);
  const samplePage = () => toast("Only page 1 has sample data", { description: "The other pages load once the ledger APIs are connected." });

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
            <span className="font-semibold text-black">Finance</span>
          </nav>
          <h1 className="mt-[5px] text-2xl font-bold leading-[30px] tracking-tight text-black">Finance Overview</h1>
          <p className={`mt-[5px] text-[13px] leading-[18px] ${GREY}`}>Monitor transactions, platform revenue, refunds, and organizer payouts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:mt-5">
          <button type="button" onClick={() => comingSoon("Date range")} className={`flex h-[34px] items-center gap-2 rounded-md bg-white px-3.5 text-[13px] font-medium shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 cursor-pointer ${NAVY}`}>
            <CalendarDays className="size-4 text-brand-accent" /> Last 30 Days <ChevronDown className="size-3.5" />
          </button>
          <button type="button" onClick={() => toast("Finance data is up to date", { description: "Sample data doesn't change until the ledger APIs are connected." })} aria-label="Refresh" className="grid size-[34px] place-items-center rounded-md bg-white text-[#3F3F46] shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 cursor-pointer">
            <RefreshCcw className="size-4" />
          </button>
          <button type="button" onClick={() => setExporting(true)} className="flex h-[34px] items-center gap-1.5 rounded-md bg-white px-3.5 text-[13px] font-medium text-brand-accent shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-[#FFF1F2] cursor-pointer">
            <Download className="size-4" /> Export Report
          </button>
        </div>
      </section>

      <div className="px-4 pb-[34px] pt-[31px] sm:px-6">
        {/* Summary */}
        <section className={`${CARD} grid grid-cols-1 overflow-hidden lg:h-[199px] lg:grid-cols-[515px_1fr]`} aria-label="Revenue summary">
          <div className="bg-[linear-gradient(135deg,#FDFBFF_0%,#FFFFFF_100%)] px-6 py-5 lg:pt-6">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-black">
                <span className="grid size-7 place-items-center rounded-md bg-brand-accent text-white">
                  <Wallet className="size-4" />
                </span>
                Platform Revenue
              </span>
              <span className="flex items-center gap-1 rounded-full bg-[#F0F0FF] px-2 text-[11px] font-semibold leading-[18px] text-brand-accent">
                <TrendingUp className="size-3" /> +{F.growth}%
              </span>
            </div>
            <div className="mt-[21px] text-[34px] font-bold leading-10 text-brand-accent">{F.revenue}</div>
            <p className={`mt-0.5 text-[13px] leading-[18px] ${GREY}`}>{F.revenueNote}</p>
            <div className="mt-[31px] flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium leading-4">
              <span className={`flex items-center gap-1.5 ${GREY}`}>
                <span className="size-2 rounded-full bg-brand-accent" /> Realized Settled Funds
              </span>
              <span className={`font-semibold ${NAVY}`}>Prev. Cycle: {F.prevCycle}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-[#F4F4F5] border-t border-[#F4F4F5] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:border-l lg:border-t-0">
            {F.cards.map((c, i) => {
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

        {/* Chart */}
        <section className={`${CARD} mt-8 px-6 pb-[54px] pt-6`} aria-label="Revenue performance">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold leading-6 tracking-tight text-black">Revenue Performance</h2>
              <p className={`text-[13px] leading-5 ${GREY}`}>Daily net platform revenue across ticket tiers and marketplace fees</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className={`flex items-center gap-1.5 text-[11px] font-medium ${NAVY}`}>
                <span className="h-0.5 w-3 rounded-full bg-brand-accent" /> Net Revenue
              </span>
              <span className={`flex items-center gap-1.5 text-[11px] ${GREY}`}>
                <span className="w-3 border-t border-dashed border-[#F7C6CE]" /> Prior Period Benchmark
              </span>
              <div role="tablist" aria-label="Revenue view" className="flex rounded-lg bg-[#F0F0FF] p-0.5">
                {VIEWS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={view === v}
                    onClick={() => setView(v)}
                    className={`h-[22px] rounded-md px-2.5 text-[11px] font-medium cursor-pointer ${view === v ? "bg-white text-brand-accent shadow-sm" : "text-[#5B4B4F]"}`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-[20px]">
            <RevenueChart key={view} points={points} view={view} />
          </div>
        </section>

        {/* Transactions */}
        <section className={`${CARD} mt-8 overflow-hidden`} aria-label="Recent transactions">
          <div className="flex flex-col gap-3 px-6 pt-6 xl:h-[108px] xl:flex-row xl:gap-[46px] xl:pt-6">
            <div className="xl:w-[402px] xl:shrink-0">
              <h2 className="text-base font-semibold leading-6 text-black">Recent Transactions</h2>
              <p className={`text-[13px] leading-[18px] ${GREY}`}>Real-time ledger entries from live ticket purchases and organizer dispersals</p>
            </div>
            <div className="min-w-0 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <label className={`flex w-full items-center gap-2 px-2.5 sm:w-[260px] ${FILTER}`}>
                  <Search className="size-4 shrink-0 text-[#6C6C6C]" />
                  <span className="sr-only">Search transactions</span>
                  <input
                    value={filters.search}
                    onChange={(e) => set("search", e.target.value)}
                    placeholder="Search transaction ID, order, organizer..."
                    className={`min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#6C6C6C] ${NAVY}`}
                  />
                </label>
                <FilterSelect
                  label="Status"
                  value={filters.status}
                  onChange={(v) => set("status", v)}
                  className="w-[114px]"
                  options={[{ value: "all", label: "All Statuses" }, ...(Object.keys(STATUS) as TransactionStatus[]).map((s) => ({ value: s, label: STATUS[s].label }))]}
                />
                <FilterSelect label="Method" value={filters.method} onChange={(v) => set("method", v)} className="w-[165px]" options={[{ value: "all", label: "All Methods" }, ...METHODS]} />
              </div>
              <p className={`mt-2.5 pl-2 text-[11px] font-medium leading-4 ${GREY}`} aria-live="polite">
                Showing {rows.length} of {total.toLocaleString("en-US")} transactions
              </p>
            </div>
          </div>

          <div className={`mt-3 hidden h-[38px] items-center bg-[#FFF1F2] px-4 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} xl:mt-0 xl:grid ${COLS}`}>
            <span>Transaction ID</span>
            <span>Event / Order</span>
            <span>Organizer</span>
            <span>Date &amp; Time</span>
            <span>Amount</span>
            <span>Payment Method</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="mt-3 xl:mt-0">
            {rows.map((t) => {
              const s = STATUS[t.status];
              return (
                <li key={t.id} className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-[#F4F4F5] p-4 last:border-b-0 sm:grid-cols-4 xl:h-[61px] xl:gap-0 xl:py-0 ${COLS}`}>
                  <span className="col-span-2 flex items-center gap-1.5 sm:col-span-1">
                    <span className="font-['Roboto_Mono',monospace] text-xs font-semibold text-brand-accent">{t.id}</span>
                    <button type="button" onClick={() => copyId(t.id)} aria-label={`Copy ${t.id}`} className="text-[#6C6C6C] hover:text-brand-accent cursor-pointer">
                      <Copy className="size-3" />
                    </button>
                  </span>
                  <div className="col-span-2 min-w-0 sm:col-span-1 xl:pr-3">
                    <div className="truncate text-[13px] font-medium leading-[18px] text-black">{t.event}</div>
                    <div className={`font-['Roboto_Mono',monospace] text-[10px] leading-[14px] ${GREY}`}>Ref: {t.orderRef}</div>
                  </div>
                  <span className={`truncate text-[13px] ${NAVY} xl:pr-3`}>{t.organizer}</span>
                  <span className={`text-[13px] ${GREY}`}>{t.date}</span>
                  <span className="text-[13px] font-semibold text-black">{t.amount}</span>
                  <span className={`flex items-center gap-1 text-xs font-medium ${GREY}`}>
                    <MethodIcon row={t} /> {t.methodLabel}
                  </span>
                  <span className={`flex h-[18px] w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium ${s.cls}`}>
                    <span className={`size-1.5 rounded-full ${s.dot}`} />
                    {s.label}
                  </span>
                  <Link href={`${ORGANIZER_FINANCE}/transactions/${t.id}`} className="justify-self-end text-xs font-semibold text-brand-accent hover:underline">
                    Details
                  </Link>
                </li>
              );
            })}
            {!rows.length && (
              <li className="px-4 py-14 text-center">
                <p className={`text-sm font-medium ${NAVY}`}>No transactions match these filters</p>
                <button type="button" onClick={() => setFilters(DEFAULTS)} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                  Clear filters
                </button>
              </li>
            )}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 xl:h-[54px] xl:py-0">
            <p className={`text-[11px] ${GREY}`}>
              Showing {rows.length ? 1 : 0} to {rows.length} of {total.toLocaleString("en-US")} transactions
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
                    {pages}
                  </button>
                </>
              )}
              <button type="button" onClick={samplePage} disabled={pages === 1} className={`h-[22px] rounded bg-[#FFF1F2] px-2.5 ${pages === 1 ? "text-[#5B4B4F]" : "cursor-pointer hover:bg-[#FFE4E6]"}`}>
                Next
              </button>
            </nav>
          </div>
        </section>

        {/* Reconciliation strip */}
        <section className="mt-[34px] flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F4F3FC] px-4 py-3 text-[11px] xl:h-[46px] xl:py-0">
          <p className={`flex items-center gap-2 ${NAVY}`}>
            <Landmark className="size-4 shrink-0 text-brand-accent" />
            <span>
              <b className="font-semibold">RBI Scheduled Escrow Reconciliation:</b> All transactions are routed via dual nodal accounts under RBI Master Direction (DPSS.CO.PD.No.1102).
            </span>
          </p>
          <p className="flex items-center gap-4 font-medium">
            <span className={NAVY}>Auto-Audit Interval: 15 mins</span>
            <span className="flex items-center gap-1.5 font-semibold text-emerald-700">
              <span className="mr-2 size-1.5 rounded-full bg-emerald-500" /> Nodes Synced
            </span>
          </p>
        </section>
      </div>

      {exporting && (
        <ExportDataModal
          filename="tixoza-transactions-sample.csv"
          total={total}
          onClose={() => setExporting(false)}
          rows={[["Transaction ID", "Event", "Order", "Organizer", "Date", "Amount", "Method", "Status"], ...rows.map((t) => [t.id, t.event, t.orderRef, t.organizer, t.date, t.amount, t.methodLabel, STATUS[t.status].label])]}
        />
      )}
    </div>
  );
}

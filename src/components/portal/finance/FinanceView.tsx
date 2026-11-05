"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Banknote, CalendarDays, ChevronDown, ChevronRight, Copy, Download, HandCoins, Percent, RefreshCcw, RotateCcw, Search, Upload, Wallet } from "lucide-react";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { DataState } from "@/components/portal/ui/DataState";
import { ORGANIZER_FINANCE, ORGANIZER_PAYOUTS, ORGANIZER_PLATFORM_RULES, ORGANIZER_REFUNDS } from "@/lib/organizer";
import { ACCOUNT_TYPES, count, dayKey, inr, organizerBalance, pickNumber, plural, revenueSeries, scalarTiles, settlementFigures, toBalanceRow, toLedgerRow, TX_TYPES, txLabel, type RevenueView } from "@/lib/portal/moneyAdapters";
import { useLedgerBalances, useLedgerEntries, useMoneyRefresh, useOrganizerBalance, usePassbook, useRefundAnalytics, useSettlement } from "@/lib/portal/moneyQueries";
import { usePortalRole } from "@/lib/session";
import { Pager } from "./Pager";
import { RevenueChart } from "./RevenueChart";

const GREY = "text-[#6C6C6C]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl bg-white shadow-[0_1px_4px_rgba(19,27,46,0.06)]";
const FILTER = "h-[30px] rounded-lg bg-[#FFF1F2] text-sm";
const COLS = "xl:grid-cols-[minmax(0,150fr)_minmax(0,250fr)_minmax(0,186fr)_minmax(0,172fr)_minmax(0,105fr)_minmax(0,170fr)_minmax(0,65fr)]";
const HEADER_BTN = "flex h-[34px] items-center gap-1.5 rounded-md bg-white px-3.5 text-[13px] font-medium text-brand-accent shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-[#FFF1F2] cursor-pointer";
const VIEWS: RevenueView[] = ["Daily", "Weekly", "Cumulative"];
const PER_PAGE = 20;
const CHART_DAYS = 30;
const CHART_ENTRIES = 500;

const DEFAULTS = { search: "", type: "all", account: "all", from: "", to: "" };

function FilterSelect({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className: string }) {
  return (
    <span className={`relative flex items-center ${FILTER} ${className}`}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`size-full appearance-none rounded-lg bg-transparent pl-3 pr-6 font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}>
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

function Summary({ label, value, note, cards, loaded }: { label: string; value: string; note: string; cards: { label: string; icon: React.ElementType; value: string; note: string }[]; loaded: boolean }) {
  return (
    <section className={`${CARD} grid grid-cols-1 overflow-hidden lg:h-[199px] lg:grid-cols-[515px_1fr]`} aria-label="Revenue summary">
      <div className="bg-[linear-gradient(135deg,#FDFBFF_0%,#FFFFFF_100%)] px-6 py-5 lg:pt-6">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-black">
          <span className="grid size-7 place-items-center rounded-md bg-brand-accent text-white">
            <Wallet className="size-4" />
          </span>
          {label}
        </span>
        <div className="mt-[21px] text-[34px] font-bold leading-10 text-brand-accent">{loaded ? value : "—"}</div>
        <p className={`mt-0.5 text-[13px] leading-[18px] ${GREY}`}>{note}</p>
      </div>
      <div className="grid grid-cols-1 divide-y divide-[#F4F4F5] border-t border-[#F4F4F5] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:border-l lg:border-t-0">
        {cards.map((c) => (
          <div key={c.label} className="flex flex-col px-6 pb-[23px] pt-6">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-medium uppercase tracking-[0.06em] ${GREY}`}>{c.label}</span>
              <c.icon className="size-4 text-[#3F3F46]" />
            </div>
            <div className="mt-[11px] text-xl font-bold leading-[26px] text-black">{loaded ? c.value : "—"}</div>
            <div className={`mt-1.5 text-[11px] leading-4 ${GREY}`}>{c.note}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function BalancesPanel() {
  const [account, setAccount] = useState("all");
  const query = useLedgerBalances(true, account === "all" ? undefined : account);
  const rows = useMemo(() => (query.data ?? []).map(toBalanceRow), [query.data]);
  return (
    <section className={`${CARD} mt-8 overflow-hidden`} aria-label="Ledger balances">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
        <div>
          <h2 className="text-base font-semibold leading-6 text-black">Ledger Balances</h2>
          <p className={`text-[13px] leading-[18px] ${GREY}`}>Current balance of every ledger account</p>
        </div>
        <FilterSelect label="Account type" value={account} onChange={setAccount} className="w-[150px]" options={[{ value: "all", label: "All Accounts" }, ...ACCOUNT_TYPES.map((a) => ({ value: a, label: txLabel(a) }))]} />
      </div>
      <DataState query={query} empty={!rows.length} emptyLabel="No ledger accounts found">
        <div className="max-h-[320px] overflow-auto">
          <table className="w-full min-w-[480px] text-[13px]">
            <thead className={`bg-[#FFF1F2] text-[11px] uppercase tracking-[0.06em] ${GREY}`}>
              <tr>
                <th className="px-6 py-2.5 text-left font-semibold">Account</th>
                <th className="py-2.5 text-left font-semibold">Type</th>
                <th className="py-2.5 pr-6 text-right font-semibold">Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#F4F4F5]">
                  <td className="px-6 py-3 font-medium text-black">{r.account}</td>
                  <td className={GREY}>{r.type}</td>
                  <td className="pr-6 text-right font-semibold text-black">{r.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataState>
    </section>
  );
}

export function FinanceView() {
  const admin = usePortalRole() === "admin";
  const [exporting, setExporting] = useState(false);
  const [view, setView] = useState<RevenueView>("Daily");
  const [filters, setFilters] = useState(DEFAULTS);
  const [page, setPage] = useState(1);
  const refresh = useMoneyRefresh();
  const set = (key: keyof typeof DEFAULTS, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const settlement = useSettlement(admin);
  const analytics = useRefundAnalytics(admin);
  const balance = useOrganizerBalance(!admin);

  const params = {
    page,
    page_size: PER_PAGE,
    tx_type: filters.type === "all" ? undefined : filters.type,
    date_from: filters.from || undefined,
    date_to: filters.to || undefined,
  };
  const entries = useLedgerEntries(admin, { ...params, account_type: filters.account === "all" ? undefined : filters.account });
  const passbook = usePassbook(!admin, params);
  const ledger = admin ? entries : passbook;

  // Platform account for admins, sale credits for organizers: both are what "revenue" means to that role.
  const [dateFrom] = useState(() => dayKey(new Date(Date.now() - (CHART_DAYS - 1) * 86_400_000).toISOString()));
  const adminChart = useLedgerEntries(admin, { account_type: "PLATFORM", date_from: dateFrom, page_size: CHART_ENTRIES });
  const organizerChart = usePassbook(!admin, { tx_type: "TICKET_SALE", date_from: dateFrom, page_size: CHART_ENTRIES });
  const chart = admin ? adminChart : organizerChart;
  const chartRows = useMemo(() => (chart.data?.results ?? []).map(toLedgerRow), [chart.data]);
  const points = useMemo(() => revenueSeries(chartRows, view, CHART_DAYS), [chartRows, view]);
  const partial = !!chart.data?.next;

  const results = useMemo(() => (ledger.data?.results ?? []).map(toLedgerRow), [ledger.data]);
  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return q ? results.filter((t) => [t.id, t.orderCode, t.account, t.event, t.typeLabel, t.note].some((v) => v.toLowerCase().includes(q))) : results;
  }, [filters.search, results]);
  const total = ledger.data?.count ?? results.length;
  const pages = Math.ceil(total / PER_PAGE);

  const money = settlementFigures(settlement.data);
  const mine = organizerBalance(balance.data);
  const refunded = pickNumber(analytics.data, "total_refunded", "total_refund_amount", "total_amount", "refunded_amount");
  const refundCount = pickNumber(analytics.data, "total_refunds", "total_requests", "count");
  const extra = admin ? scalarTiles(analytics.data) : [];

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
          <p className={`mt-[5px] text-[13px] leading-[18px] ${GREY}`}>{admin ? "Monitor the ledger, platform revenue, refunds, and organizer payouts." : "Your balance, passbook and payouts."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:mt-5">
          <Link href={ORGANIZER_PAYOUTS} className={HEADER_BTN}>
            <HandCoins className="size-4" /> Payouts
          </Link>
          {admin && (
            <>
              <Link href={ORGANIZER_REFUNDS} className={HEADER_BTN}>
                <RotateCcw className="size-4" /> Refunds
              </Link>
              <Link href={ORGANIZER_PLATFORM_RULES} className={HEADER_BTN}>
                <Percent className="size-4" /> Fee Rules
              </Link>
            </>
          )}
          <button type="button" onClick={() => void refresh()} disabled={ledger.isFetching} aria-label="Refresh" className="grid size-[34px] place-items-center rounded-md bg-white text-[#3F3F46] shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 disabled:opacity-50 cursor-pointer">
            <RefreshCcw className={`size-4 ${ledger.isFetching ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={() => setExporting(true)} className={HEADER_BTN}>
            <Download className="size-4" /> Export Page
          </button>
        </div>
      </section>

      <div className="px-4 pb-[34px] pt-[31px] sm:px-6">
        {admin ? (
          <Summary
            label="Platform Earnings"
            value={inr(money.platform)}
            note="Total platform earnings from the settlement report"
            loaded={!!settlement.data}
            cards={[
              { label: "Organizer Balances", icon: Upload, value: inr(money.organizers), note: "Pending payout" },
              { label: "Escrow", icon: Banknote, value: inr(money.escrow), note: "Refunds in flight" },
              { label: "Refunds", icon: RotateCcw, value: analytics.data ? inr(refunded) : "—", note: refundCount === null ? "Across the platform" : plural(refundCount, "refund") },
            ]}
          />
        ) : (
          <Summary
            label="Current Balance"
            value={inr(mine.balance)}
            note="Your ledger balance"
            loaded={!!balance.data}
            cards={[
              { label: "Withdrawable", icon: Upload, value: inr(mine.withdrawable), note: "Credits from ended events" },
              { label: "Total Earned", icon: Banknote, value: inr(mine.earned), note: "Credits to date" },
              { label: "Total Withdrawn", icon: RotateCcw, value: inr(mine.withdrawn), note: "Debits to date" },
            ]}
          />
        )}
        {(settlement.isError || analytics.isError || balance.isError) && <p className="mt-2 text-xs text-[#BE123C]">Some figures couldn&apos;t be loaded. Use refresh to try again.</p>}

        {extra.length > 0 && (
          <section className={`${CARD} mt-8 grid grid-cols-2 gap-px overflow-hidden bg-[#F4F4F5] sm:grid-cols-3 xl:grid-cols-6`} aria-label="Refund analytics">
            {extra.slice(0, 6).map((t) => (
              <div key={t.label} className="bg-white px-5 py-4">
                <div className={`text-[11px] font-medium ${GREY}`}>{t.label}</div>
                <div className="mt-1 text-base font-bold text-black">{t.value}</div>
              </div>
            ))}
          </section>
        )}

        {/* Chart */}
        <section className={`${CARD} mt-8 px-6 pb-10 pt-6`} aria-label="Revenue performance">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold leading-6 tracking-tight text-black">Revenue Performance</h2>
              <p className={`text-[13px] leading-5 ${GREY}`}>{admin ? "Platform account ledger movement" : "Ticket sale credits"}, last {CHART_DAYS} days</p>
            </div>
            <div role="tablist" aria-label="Revenue view" className="flex rounded-lg bg-[#F0F0FF] p-0.5">
              {VIEWS.map((v) => (
                <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`h-[22px] rounded-md px-2.5 text-[11px] font-medium cursor-pointer ${view === v ? "bg-white text-brand-accent shadow-sm" : "text-[#5B4B4F]"}`}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-[20px]">
            <DataState query={chart} empty={!points.length} emptyLabel="No ledger movement in the last 30 days">
              {points.length > 0 && <RevenueChart key={view} points={points} view={view} />}
              {partial && <p className={`mt-2 text-[11px] ${GREY}`}>Based on the latest {count(chartRows.length)} ledger entries.</p>}
            </DataState>
          </div>
        </section>

        {admin && <BalancesPanel />}

        {/* Ledger */}
        <section className={`${CARD} mt-8 overflow-hidden`} aria-label="Ledger entries">
          <div className="flex flex-col gap-3 px-6 py-6 xl:flex-row xl:gap-[46px]">
            <div className="xl:w-[300px] xl:shrink-0">
              <h2 className="text-base font-semibold leading-6 text-black">{admin ? "Ledger Entries" : "Passbook"}</h2>
              <p className={`text-[13px] leading-[18px] ${GREY}`}>{admin ? "Every entry across all accounts" : "Every entry on your account, most recent first"}</p>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <label className={`flex w-full items-center gap-2 px-2.5 sm:w-[220px] ${FILTER}`}>
                  <Search className="size-4 shrink-0 text-[#6C6C6C]" />
                  <span className="sr-only">Search this page</span>
                  <input value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search this page..." className={`min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#6C6C6C] ${NAVY}`} />
                </label>
                <FilterSelect label="Transaction type" value={filters.type} onChange={(v) => set("type", v)} className="w-[170px]" options={[{ value: "all", label: "All Types" }, ...TX_TYPES.map((t) => ({ value: t, label: txLabel(t) }))]} />
                {admin && <FilterSelect label="Account type" value={filters.account} onChange={(v) => set("account", v)} className="w-[140px]" options={[{ value: "all", label: "All Accounts" }, ...ACCOUNT_TYPES.map((a) => ({ value: a, label: txLabel(a) }))]} />}
                <label className={`flex items-center gap-1.5 px-2.5 ${FILTER}`}>
                  <CalendarDays className="size-3.5 text-brand-accent" />
                  <span className="sr-only">From date</span>
                  <input type="date" value={filters.from} onChange={(e) => set("from", e.target.value)} className={`bg-transparent text-xs outline-none ${NAVY}`} />
                </label>
                <label className={`flex items-center gap-1.5 px-2.5 ${FILTER}`}>
                  <span className="sr-only">To date</span>
                  <input type="date" value={filters.to} onChange={(e) => set("to", e.target.value)} className={`bg-transparent text-xs outline-none ${NAVY}`} />
                </label>
              </div>
              <p className={`mt-2.5 pl-2 text-[11px] font-medium leading-4 ${GREY}`} aria-live="polite">
                Showing {rows.length} of {plural(total, "entry", "entries")}
              </p>
            </div>
          </div>

          <div className={`hidden h-[38px] items-center bg-[#FFF1F2] px-4 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
            <span>Entry ID</span>
            <span>Event / Order</span>
            <span>Account</span>
            <span>Date &amp; Time</span>
            <span>Amount</span>
            <span>Type</span>
            <span className="text-right">Actions</span>
          </div>
          <DataState query={ledger} empty={!rows.length} emptyLabel={filters === DEFAULTS ? "No ledger entries yet" : "No entries match these filters"}>
            <ul>
              {rows.map((t) => (
                <li key={t.id} className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-[#F4F4F5] p-4 last:border-b-0 sm:grid-cols-4 xl:h-[61px] xl:gap-0 xl:py-0 ${COLS}`}>
                  <span className="col-span-2 flex min-w-0 items-center gap-1.5 sm:col-span-1">
                    <span className="truncate font-['Roboto_Mono',monospace] text-xs font-semibold text-brand-accent">{t.id.slice(0, 13)}</span>
                    <button type="button" onClick={() => copyId(t.id)} aria-label={`Copy ${t.id}`} className="text-[#6C6C6C] hover:text-brand-accent cursor-pointer">
                      <Copy className="size-3" />
                    </button>
                  </span>
                  <div className="col-span-2 min-w-0 sm:col-span-1 xl:pr-3">
                    <div className="truncate text-[13px] font-medium leading-[18px] text-black">{t.event === "—" && t.note ? t.note : t.event}</div>
                    <div className={`truncate font-['Roboto_Mono',monospace] text-[10px] leading-[14px] ${GREY}`}>{t.orderCode ? `Ref: ${t.orderCode}` : "No linked order"}</div>
                  </div>
                  <span className={`truncate text-[13px] ${NAVY} xl:pr-3`}>{t.account}</span>
                  <span className={`text-[13px] ${GREY}`}>{t.date}</span>
                  <span className={`text-[13px] font-semibold ${t.amount !== null && t.amount < 0 ? "text-[#BE123C]" : "text-black"}`}>{t.amountText}</span>
                  <span className={`truncate text-xs font-medium ${GREY}`}>{t.typeLabel}</span>
                  {t.orderCode ? (
                    <Link href={`${ORGANIZER_FINANCE}/transactions/${encodeURIComponent(t.orderCode)}`} className="justify-self-end text-xs font-semibold text-brand-accent hover:underline">
                      Details
                    </Link>
                  ) : (
                    <span className="justify-self-end text-xs text-zinc-400">—</span>
                  )}
                </li>
              ))}
            </ul>
          </DataState>
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 xl:h-[54px] xl:py-0">
            <p className={`text-[11px] ${GREY}`}>{count(total)} entries</p>
            <Pager page={page} pages={pages} onPage={setPage} />
          </div>
        </section>
      </div>

      {exporting && <ExportDataModal filename="tixoza-ledger.csv" total={rows.length} onClose={() => setExporting(false)} rows={[["Entry ID", "Type", "Event", "Order", "Account", "Date", "Amount", "Note"], ...rows.map((t) => [t.id, t.typeLabel, t.event, t.orderCode, t.account, t.date, t.amount ?? "", t.note])]} />}
    </div>
  );
}

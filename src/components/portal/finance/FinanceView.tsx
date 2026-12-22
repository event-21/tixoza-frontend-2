"use client";

import React, { useDeferredValue, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Banknote, CalendarDays, ChevronRight, Copy, Download, HandCoins, Percent, RefreshCcw, RotateCcw, Search, Upload, Wallet } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { DataState } from "@/components/portal/ui/DataState";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";
import { ADMIN_FINANCE, ADMIN_PAYOUTS, ADMIN_PLATFORM_RULES, ADMIN_REFUNDS } from "@/lib/organizer";
import { ACCOUNT_TYPES, count, inr, pickNumber, plural, revenueFromSeries, scalarTiles, settlementFigures, toBalanceRow, toLedgerRow, TX_TYPES, txLabel, type RevenueView } from "@/lib/portal/moneyAdapters";
import { useAdminRevenueSeries, useLedgerBalances, useLedgerEntries, useMoneyRefresh, useRefundAnalytics, useSettlement } from "@/lib/portal/moneyQueries";
import { Pager } from "./Pager";
import { RevenueChart } from "./RevenueChart";
import { TabIndicator, useSlidingIndicator } from "@/components/ui/SlidingTabs";

const GREY = "text-body";
const NAVY = "text-ink";
const CARD = "rounded-xl bg-surface shadow-[0_1px_4px_rgba(19,27,46,0.06)]";
const FILTER = "h-[30px] rounded-lg bg-blush text-sm";
const COLS = "xl:grid-cols-[minmax(0,150fr)_minmax(0,250fr)_minmax(0,186fr)_minmax(0,172fr)_minmax(0,105fr)_minmax(0,170fr)_minmax(0,65fr)]";
const HEADER_BTN = "flex h-[34px] items-center gap-1.5 rounded-md bg-surface px-3.5 text-[13px] font-medium text-brand-accent shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-blush cursor-pointer";
const VIEWS: RevenueView[] = ["Daily", "Weekly", "Cumulative"];
const PER_PAGE = 20;
const CHART_DAYS = 30;
const CHART_RANGE = "30d";

const DEFAULTS = { search: "", type: "all", account: "all", from: "", to: "" };

function FilterSelect({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className: string }) {
  return (
    <Dropdown aria-label={label} value={value} onValueChange={onChange} options={options} className={`pl-3 pr-2 font-medium ${FILTER} ${NAVY} ${className}`} />
  );
}

/** Line/bar chart placeholder while the revenue series loads. */
function ChartSkeleton() {
  const heights = [30, 48, 40, 62, 55, 72, 50, 66, 80, 58, 70, 88];
  return (
    <SkeletonRegion label="Loading revenue chart" className="flex h-[240px] items-end gap-2 sm:gap-3">
      {heights.map((h, i) => (
        <span key={i} className="flex-1" style={{ height: `${h}%` }}>
          <Bone className="size-full rounded-b-none rounded-t-md" />
        </span>
      ))}
    </SkeletonRegion>
  );
}

function Summary({ label, value, note, cards, loaded, loading }: { label: string; value: string; note: string; cards: { label: string; icon: React.ElementType; value: string; note: string; loading?: boolean }[]; loaded: boolean; loading?: boolean }) {
  return (
    <section className={`${CARD} grid grid-cols-1 overflow-hidden lg:h-[199px] lg:grid-cols-[515px_1fr]`} aria-label="Revenue summary">
      <div className="bg-[linear-gradient(135deg,var(--color-hex-fdfbff)_0%,var(--color-popover)_100%)] px-6 py-5 lg:pt-6">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-foreground">
          <span className="grid size-7 place-items-center rounded-md bg-brand-accent dark:bg-[#c73f50] text-white">
            <Wallet className="size-4" />
          </span>
          {label}
        </span>
        <div className="mt-[21px] text-[34px] font-bold leading-10 text-brand-accent">{loading ? <Bone className="h-10 w-48" /> : loaded ? value : "—"}</div>
        <p className={`mt-0.5 text-[13px] leading-[18px] ${GREY}`}>{note}</p>
      </div>
      <div className="grid grid-cols-1 divide-y divide-hex-f4f4f5 border-t border-hex-f4f4f5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:border-l lg:border-t-0">
        {cards.map((c) => (
          <div key={c.label} className="flex flex-col px-6 pb-[23px] pt-6">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-medium uppercase tracking-[0.06em] ${GREY}`}>{c.label}</span>
              <c.icon className="size-4 text-hex-3f3f46" />
            </div>
            <div className="mt-[11px] text-xl font-bold leading-[26px] text-foreground">{loading || c.loading ? <Bone className="h-[26px] w-24" /> : loaded ? c.value : "—"}</div>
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
          <h2 className="text-base font-semibold leading-6 text-foreground">Ledger Balances</h2>
          <p className={`text-[13px] leading-[18px] ${GREY}`}>Current balance of every ledger account</p>
        </div>
        <FilterSelect label="Account type" value={account} onChange={setAccount} className="w-[150px]" options={[{ value: "all", label: "All Accounts" }, ...ACCOUNT_TYPES.map((a) => ({ value: a, label: txLabel(a) }))]} />
      </div>
      <DataState query={query} empty={!rows.length} emptyLabel="No ledger accounts found">
        <div className="max-h-[320px] overflow-auto">
          <table className="w-full min-w-[480px] text-[13px]">
            <thead className={`bg-blush text-[11px] uppercase tracking-[0.06em] ${GREY}`}>
              <tr>
                <th className="px-6 py-2.5 text-left font-semibold">Account</th>
                <th className="py-2.5 text-left font-semibold">Type</th>
                <th className="py-2.5 pr-6 text-right font-semibold">Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-hex-f4f4f5">
                  <td className="px-6 py-3 font-medium text-foreground">{r.account}</td>
                  <td className={GREY}>{r.type}</td>
                  <td className="pr-6 text-right font-semibold text-foreground">{r.balance}</td>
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
  const [exporting, setExporting] = useState(false);
  const [view, setView] = useState<RevenueView>("Daily");
  const viewList = useRef<HTMLDivElement>(null);
  const viewSlider = useSlidingIndicator(viewList, view);
  const [filters, setFilters] = useState(DEFAULTS);
  const [page, setPage] = useState(1);
  const refresh = useMoneyRefresh();
  const set = (key: keyof typeof DEFAULTS, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const settlement = useSettlement(true);
  const analytics = useRefundAnalytics(true);

  const search = useDeferredValue(filters.search.trim());
  const params = {
    page,
    page_size: PER_PAGE,
    tx_type: filters.type === "all" ? undefined : filters.type,
    date_from: filters.from || undefined,
    date_to: filters.to || undefined,
    search: search || undefined,
  };
  const ledger = useLedgerEntries(true, { ...params, account_type: filters.account === "all" ? undefined : filters.account });

  const chart = useAdminRevenueSeries(true, CHART_RANGE);
  const points = useMemo(() => revenueFromSeries(chart.data?.series, view), [chart.data, view]);

  // The server searches every page (order code, event, narration).
  const rows = useMemo(() => (ledger.data?.results ?? []).map(toLedgerRow), [ledger.data]);
  const total = ledger.data?.count ?? rows.length;
  const pages = Math.ceil(total / PER_PAGE);

  const money = settlementFigures(settlement.data);
  const refunded = pickNumber(analytics.data, "total_refunded", "total_refund_amount", "total_amount", "refunded_amount");
  const refundCount = pickNumber(analytics.data, "total_refunds", "total_requests", "count");
  const extra = scalarTiles(analytics.data);

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast(`Copied ${id}`);
    } catch {
      toast("Couldn't copy the ID");
    }
  };

  return (
    <div className="min-h-[calc(100vh-116px)] bg-hex-faf8ff font-['Roboto',sans-serif]">
      {/* Header */}
      <section className="flex flex-col gap-3 border-b border-hex-f1eff7 bg-surface px-4 pb-[23px] pt-[22px] sm:px-6 lg:h-[120px] lg:flex-row lg:items-start lg:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-medium leading-4 text-hex-5b4b4f">
            Platform <ChevronRight className="size-3" />
            <span className="font-semibold text-foreground">Finance</span>
          </nav>
          <h1 className="mt-[5px] text-2xl font-bold leading-[30px] tracking-tight text-foreground">Finance Overview</h1>
          <p className={`mt-[5px] text-[13px] leading-[18px] ${GREY}`}>Monitor the ledger, platform revenue, refunds, and organizer payouts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:mt-5">
          <Link href={ADMIN_PAYOUTS} className={HEADER_BTN}>
            <HandCoins className="size-4" /> Payouts
          </Link>
          <Link href={ADMIN_REFUNDS} className={HEADER_BTN}>
            <RotateCcw className="size-4" /> Refunds
          </Link>
          <Link href={ADMIN_PLATFORM_RULES} className={HEADER_BTN}>
            <Percent className="size-4" /> Fee Rules
          </Link>
          <button type="button" onClick={() => void refresh()} disabled={ledger.isFetching} aria-label="Refresh" className="grid size-[34px] place-items-center rounded-md bg-surface text-hex-3f3f46 shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 disabled:opacity-50 cursor-pointer">
            <RefreshCcw className={`size-4 ${ledger.isFetching ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={() => setExporting(true)} className={HEADER_BTN}>
            <Download className="size-4" /> Export Page
          </button>
        </div>
      </section>

      <div className="px-4 pb-[34px] pt-[31px] sm:px-6">
        <Summary
          label="Platform Earnings"
          value={inr(money.platform)}
          note="Total platform earnings from the settlement report"
          loaded={!!settlement.data}
          loading={settlement.isPending}
          cards={[
            { label: "Organizer Balances", icon: Upload, value: inr(money.organizers), note: "Pending payout" },
            { label: "Escrow", icon: Banknote, value: inr(money.escrow), note: "Refunds in flight" },
            { label: "Refunds", icon: RotateCcw, loading: analytics.isPending, value: analytics.data ? inr(refunded) : "—", note: refundCount === null ? "Across the platform" : plural(refundCount, "refund") },
          ]}
        />
        {(settlement.isError || analytics.isError) && <p className="mt-2 text-xs text-primary-dark">Some figures couldn&apos;t be loaded. Use refresh to try again.</p>}

        {extra.length > 0 && (
          <section className={`${CARD} mt-8 grid grid-cols-2 gap-px overflow-hidden bg-hex-f4f4f5 sm:grid-cols-3 xl:grid-cols-6`} aria-label="Refund analytics">
            {extra.slice(0, 6).map((t) => (
              <div key={t.label} className="bg-surface px-5 py-4">
                <div className={`text-[11px] font-medium ${GREY}`}>{t.label}</div>
                <div className="mt-1 text-base font-bold text-foreground">{t.value}</div>
              </div>
            ))}
          </section>
        )}

        {/* Chart */}
        <section className={`${CARD} mt-8 px-6 pb-10 pt-6`} aria-label="Revenue performance">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold leading-6 tracking-tight text-foreground">Revenue Performance</h2>
              <p className={`text-[13px] leading-5 ${GREY}`}>Platform account ledger movement, last {CHART_DAYS} days</p>
            </div>
            <div ref={viewList} role="tablist" aria-label="Revenue view" className="relative flex rounded-lg bg-hex-f0f0ff p-0.5">
              <TabIndicator state={viewSlider} className="rounded-md bg-surface shadow-sm" />
              {VIEWS.map((v) => (
                <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`relative z-10 h-[22px] rounded-md px-2.5 text-[11px] font-medium transition-colors duration-200 cursor-pointer ${view === v ? `text-brand-accent ${viewSlider.ready ? "" : "bg-surface shadow-sm"}` : "text-hex-5b4b4f"}`}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-[20px]">
            <DataState query={chart} empty={!points.length} emptyLabel="No ledger movement in the last 30 days" skeleton={<ChartSkeleton />}>
              {points.length > 0 && <RevenueChart key={view} points={points} view={view} />}
            </DataState>
          </div>
        </section>

        <BalancesPanel />

        {/* Ledger */}
        <section className={`${CARD} mt-8 overflow-hidden`} aria-label="Ledger entries">
          <div className="flex flex-col gap-3 px-6 py-6 xl:flex-row xl:gap-[46px]">
            <div className="xl:w-[300px] xl:shrink-0">
              <h2 className="text-base font-semibold leading-6 text-foreground">Ledger Entries</h2>
              <p className={`text-[13px] leading-[18px] ${GREY}`}>Every entry across all accounts</p>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <label className={`flex w-full items-center gap-2 px-2.5 sm:w-[220px] ${FILTER}`}>
                  <Search className="size-4 shrink-0 text-body" />
                  <span className="sr-only">Search this page</span>
                  <input value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search this page..." className={`min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-body ${NAVY}`} />
                </label>
                <FilterSelect label="Transaction type" value={filters.type} onChange={(v) => set("type", v)} className="w-[170px]" options={[{ value: "all", label: "All Types" }, ...TX_TYPES.map((t) => ({ value: t, label: txLabel(t) }))]} />
                <FilterSelect label="Account type" value={filters.account} onChange={(v) => set("account", v)} className="w-[140px]" options={[{ value: "all", label: "All Accounts" }, ...ACCOUNT_TYPES.map((a) => ({ value: a, label: txLabel(a) }))]} />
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

          <div className={`hidden h-[38px] items-center bg-blush px-4 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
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
                <li key={t.id} className={`grid grid-cols-2 items-center gap-x-4 gap-y-2 border-b border-hex-f4f4f5 p-4 last:border-b-0 sm:grid-cols-4 xl:h-[61px] xl:gap-0 xl:py-0 ${COLS}`}>
                  <span className="col-span-2 flex min-w-0 items-center gap-1.5 sm:col-span-1">
                    <span className="truncate font-['Roboto_Mono',monospace] text-xs font-semibold text-brand-accent">{t.id.slice(0, 13)}</span>
                    <button type="button" onClick={() => copyId(t.id)} aria-label={`Copy ${t.id}`} className="text-body hover:text-brand-accent cursor-pointer">
                      <Copy className="size-3" />
                    </button>
                  </span>
                  <div className="col-span-2 min-w-0 sm:col-span-1 xl:pr-3">
                    <div className="truncate text-[13px] font-medium leading-[18px] text-foreground">{t.event === "—" && t.note ? t.note : t.event}</div>
                    <div className={`truncate font-['Roboto_Mono',monospace] text-[10px] leading-[14px] ${GREY}`}>{t.orderCode ? `Ref: ${t.orderCode}` : "No linked order"}</div>
                  </div>
                  <span className={`truncate text-[13px] ${NAVY} xl:pr-3`}>{t.account}</span>
                  <span className={`text-[13px] ${GREY}`}>{t.date}</span>
                  <span className={`text-[13px] font-semibold ${t.amount !== null && t.amount < 0 ? "text-primary-dark" : "text-foreground"}`}>{t.amountText}</span>
                  <span className={`truncate text-xs font-medium ${GREY}`}>{t.typeLabel}</span>
                  {t.orderCode ? (
                    <Link href={`${ADMIN_FINANCE}/transactions/${encodeURIComponent(t.orderCode)}`} className="justify-self-end text-xs font-semibold text-brand-accent hover:underline">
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

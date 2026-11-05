"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Building2,
  CircleCheck,
  CircleEllipsis,
  CircleX,
  EyeOff,
  History,
  HandCoins,
  MessageSquareText,
  PlusCircle,
  ReceiptText,
  RefreshCcw,
  Ticket,
  UserSearch,
  Users,
  Wallet,
} from "lucide-react";
import { BackendNotice, BACKEND_PENDING } from "@/components/portal/ui/DataState";
import { ORGANIZER_BOOKINGS, ORGANIZER_EVENT_REVIEW, ORGANIZER_EVENTS, ORGANIZER_FINANCE, ORGANIZER_NEW_EVENT, ORGANIZER_PAYOUTS, ORGANIZER_REFUNDS, ORGANIZER_USERS } from "@/lib/organizer";
import {
  bookingSeries,
  count,
  countBy,
  dateTime,
  inr,
  monthlySeries,
  orderStatus,
  plural,
  organizerBalance,
  organizerKpis,
  settlementFigures,
  toOrderRow,
  type BookingRange,
  type OrderRow,
  type Tone,
} from "@/lib/portal/moneyAdapters";
import {
  useAdminEvents,
  useAdminOrders,
  useAdminUsers,
  useAdminWithdrawals,
  useMonthlySales,
  useMoneyRefresh,
  useMyEvents,
  useOrganizerBalance,
  useOrganizerKpis,
  usePendingRefunds,
  useRecentOrders,
  useRefundAnalytics,
  useSettlement,
} from "@/lib/portal/moneyQueries";
import { usePortalRole } from "@/lib/session";
import { BookingActivityChart } from "./BookingActivityChart";

const CARD = "rounded-xl border border-zinc-200 bg-white";
const MONO = "font-['Roboto_Mono',monospace]";
const CARD_HEAD = "text-base font-semibold leading-6 text-black";
const CARD_SUB = "mt-[3px] text-[13px] leading-5 text-[#6C6C6C]";
const TABLE_COLS = "md:grid-cols-[1fr_200px_229px_181px]";
const QUICK = "flex h-8 items-center gap-1.5 rounded border border-zinc-200 bg-white px-[13px] text-[13px] font-medium text-zinc-700 hover:bg-zinc-50";
const QUICK_MAIN = "flex h-8 items-center gap-[7px] rounded bg-brand-accent px-3.5 text-[13px] font-medium text-white hover:bg-[#b23546]";
const RANGES: BookingRange[] = ["7D", "30D", "90D", "1Y"];
const RECENT = 6;

function Kpi({ label, icon: Icon, value, compact, children }: { label: string; icon: React.ElementType; value: string; compact?: boolean; children?: React.ReactNode }) {
  return (
    <div className={`${CARD} px-3.5 py-4 sm:px-5 sm:pb-[21px] sm:pt-5`}>
      <div className="flex items-start justify-between gap-2">
        <span className="pt-1 text-[10px] font-semibold uppercase leading-4 tracking-[0.06em] text-[#6C6C6C] sm:pt-[7px] sm:text-[11px]">{label}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#FFF1F2] sm:size-8">
          <Icon className="size-4 text-brand-accent" />
        </span>
      </div>
      <div className={`text-[22px] font-bold leading-7 tracking-tight text-black sm:text-[28px] sm:leading-8 ${compact ? "mt-2.5" : "mt-2.5 sm:mt-3.5"}`}>{value}</div>
      <div className={`flex min-h-4 flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-[#6C6C6C] sm:text-xs ${compact ? "mt-2" : "mt-2 sm:mt-[9px]"}`}>{children}</div>
    </div>
  );
}

/** Three text lines with a pencil. Lucide has no match for the design's draft icon. */
function DraftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M1.5 3.5h10M1.5 7h10M1.5 10.5h5.5" />
      <path d="m9 14 .4-1.8 3.8-3.8a1 1 0 0 1 1.4 1.4l-3.8 3.8z" />
    </svg>
  );
}

/** Status colours are reserved for state and always ship with an icon and a label. `minBar` keeps small slices visible. */
const OVERVIEW = [
  { key: "published", label: "Published", icon: CircleCheck, iconCls: "text-emerald-600", bar: "bg-emerald-600", count: "text-zinc-900", minBar: 0 },
  { key: "pending_approval", label: "Pending Review", icon: CircleEllipsis, iconCls: "text-amber-600", bar: "bg-amber-500", count: "text-amber-700", minBar: 2 },
  { key: "draft", label: "Draft", icon: DraftIcon, iconCls: "text-zinc-400", bar: "bg-zinc-400", count: "text-zinc-900", minBar: 0 },
  { key: "unpublished", label: "Unpublished", icon: EyeOff, iconCls: "text-zinc-500", bar: "bg-zinc-500", count: "text-zinc-900", minBar: 0 },
  { key: "cancelled", label: "Cancelled", icon: CircleX, iconCls: "text-rose-600", bar: "bg-rose-500", count: "text-rose-700", minBar: 0 },
] as const;

const BADGE: Record<Tone, { cls: string; dot: string }> = {
  warning: { cls: "border-amber-200 bg-amber-50 text-amber-800", dot: "bg-amber-600" },
  success: { cls: "border-emerald-200 bg-emerald-50 text-emerald-800", dot: "bg-emerald-600" },
  info: { cls: "border-sky-200 bg-sky-50 text-sky-800", dot: "bg-sky-600" },
  danger: { cls: "border-rose-200 bg-rose-50 text-rose-800", dot: "bg-rose-600" },
  neutral: { cls: "border-zinc-200 bg-zinc-50 text-zinc-700", dot: "bg-zinc-500" },
};

type Loadable = { isError: boolean };

function Header({ onRefresh, refreshing }: { onRefresh: () => void; refreshing: boolean }) {
  return (
    <section className={`${CARD} flex flex-col gap-4 px-5 py-5 sm:h-[100px] sm:flex-row sm:items-center sm:justify-between sm:py-0`}>
      <div>
        <h1 className="text-[26px] font-bold leading-8 tracking-tight text-black">Dashboard</h1>
        <p className="mt-[5px] text-sm leading-5 text-[#6C6C6C]">Monitor platform activity and manage Tixoza operations.</p>
      </div>
      <button type="button" onClick={onRefresh} disabled={refreshing} className="grid size-8 shrink-0 place-items-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-50 disabled:opacity-50 cursor-pointer" aria-label="Refresh">
        <RefreshCcw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
      </button>
    </section>
  );
}

function QuickOps({ children }: { children: React.ReactNode }) {
  return (
    <section className={`${CARD} flex flex-col gap-3 px-5 py-4 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:py-0`}>
      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]">
        <span className="h-3.5 w-1.5 rounded-sm bg-brand-accent" />
        Quick Ops
      </span>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </section>
  );
}

function EmptyChart({ label }: { label: string }) {
  return <p className="grid h-[250px] place-items-center px-6 text-center text-sm text-[#6C6C6C]">{label}</p>;
}

function EventOverview({ statuses, total }: { statuses: Record<string, number>; total: number | null }) {
  return (
    <div className={`${CARD} flex flex-col px-5 pb-5 pt-[19px]`}>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
        <div>
          <h2 className={CARD_HEAD}>Event Overview</h2>
          <p className={CARD_SUB}>Lifecycle distribution across the catalog.</p>
        </div>
        <span className="shrink-0 rounded bg-zinc-100 px-2 py-1 text-[11px] font-medium leading-[13px] text-zinc-600">{count(total)} Total</span>
      </div>
      <ul className="mt-4 space-y-4">
        {OVERVIEW.map((s) => {
          const n = statuses[s.key] ?? 0;
          const pct = total ? (n / total) * 100 : 0;
          return (
            <li key={s.key}>
              <div className="flex h-5 items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[13px] font-medium text-zinc-900">
                  <s.icon className={`size-3.5 ${s.iconCls}`} />
                  {s.label}
                </span>
                <span className={`${MONO} text-[13px]`}>
                  <b className={`font-bold ${s.count}`}>{total === null ? "—" : count(n)}</b> {total !== null && <span className="text-xs text-zinc-400">({pct.toFixed(1)}%)</span>}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100" role="presentation">
                <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${n ? Math.max(pct, s.minBar) : 0}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <Link href={ORGANIZER_EVENTS} className="mt-8 flex h-[38px] items-center justify-between rounded border border-zinc-200 bg-zinc-50 px-3.5 text-[13px] font-medium text-brand-accent hover:bg-[#FFF1F2]">
        View All Events Catalog <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

function RecentOrders({ title, subtitle, rows, pending, failed }: { title: string; subtitle: string; rows: OrderRow[]; pending: boolean; failed: boolean }) {
  return (
    <section className={`${CARD} overflow-hidden`}>
      <div className="flex flex-col gap-2 px-5 pb-5 pt-[19px] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className={CARD_HEAD}>{title}</h2>
          <p className="mt-0.5 text-[13px] leading-5 text-[#6C6C6C]">{subtitle}</p>
        </div>
        <button type="button" disabled title={BACKEND_PENDING} className="flex items-center gap-1.5 text-[13px] font-medium text-brand-accent opacity-50">
          <History className="size-3.5" /> View Audit Log
        </button>
      </div>
      <div className={`hidden h-11 items-center border-y-2 border-[#F1F1F3] bg-[#FBFBFB] px-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C] md:grid ${TABLE_COLS}`}>
        <span>Booking</span>
        <span>Order</span>
        <span>Date / Time</span>
        <span>Status</span>
      </div>
      <ul className="border-t border-zinc-100 md:border-t-0">
        {rows.map((o) => {
          const s = orderStatus(o.status);
          const badge = BADGE[s.tone];
          return (
            <li key={o.code} className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 border-b-2 border-[#F1F1F3] px-5 py-4 last:border-b-0 md:h-[68px] md:items-center md:gap-0 md:py-0 ${TABLE_COLS}`}>
              <div className="contents md:flex md:items-center md:gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700">
                  <ReceiptText className="size-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium leading-5 text-black">{o.event}</div>
                  <div className="mt-0.5 truncate text-xs leading-4 text-[#6C6C6C]">
                    {o.buyer || o.email || "—"} • {o.amount}
                  </div>
                </div>
              </div>
              <div className="col-start-2 flex flex-wrap items-center gap-2 md:contents">
                <Link href={`${ORGANIZER_BOOKINGS}/${encodeURIComponent(o.code)}`} className={`${MONO} w-fit rounded border border-zinc-200 bg-zinc-100 px-2 text-xs leading-[18px] text-zinc-600 hover:text-brand-accent`}>
                  {o.code}
                </Link>
                <span className="text-xs text-[#6C6C6C] md:text-[13px]">{dateTime(o.createdAt)}</span>
                <span className={`flex h-[23px] w-fit items-center gap-1.5 rounded border px-2 text-[11px] font-semibold ${badge.cls}`}>
                  <span className={`size-1.5 rounded-full ${badge.dot}`} />
                  {s.label}
                </span>
              </div>
            </li>
          );
        })}
        {!rows.length && <li className="px-5 py-10 text-center text-sm text-[#6C6C6C]">{pending ? "Loading…" : failed ? "Recent orders couldn't be loaded." : "No orders yet."}</li>}
      </ul>
    </section>
  );
}

function useRefreshing(queries: { refetch: () => unknown; isFetching: boolean }[]) {
  const refresh = useMoneyRefresh();
  return { refresh, refreshing: queries.some((q) => q.isFetching) };
}

function SomeFailed({ queries }: { queries: Loadable[] }) {
  return queries.some((q) => q.isError) ? <BackendNotice>Some figures couldn&apos;t be loaded, so they show “—”. Use refresh to try again.</BackendNotice> : null;
}

function AdminDashboard() {
  const users = useAdminUsers(true);
  const events = useAdminEvents(true);
  const orders = useAdminOrders(true);
  const settlement = useSettlement(true);
  const analytics = useRefundAnalytics(true);
  const refunds = usePendingRefunds(true);
  const withdrawals = useAdminWithdrawals(true);
  const queries = [users, events, orders, settlement, analytics, refunds, withdrawals];
  const { refresh, refreshing } = useRefreshing(queries);
  const [range, setRange] = useState<BookingRange>("30D");

  const rows = useMemo(() => (orders.data ?? []).map(toOrderRow), [orders.data]);
  const days = useMemo(() => rows.map((o) => o.day), [rows]);
  const points = useMemo(() => bookingSeries(days, range), [days, range]);
  const total = points.reduce((sum, p) => sum + p.bookings, 0);
  const recent = useMemo(() => [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, RECENT), [rows]);
  const roles = countBy(users.data, (u) => u.role);
  const statuses = countBy(events.data, (e) => e.status);
  const money = settlementFigures(settlement.data);
  const openPayouts = (withdrawals.data ?? []).filter((w) => w.status === "pending").length;

  return (
    <div className="space-y-6 px-4 pb-10 pt-6 font-['Roboto',sans-serif] sm:px-6 sm:pb-[55px]">
      <Header onRefresh={refresh} refreshing={refreshing} />
      <SomeFailed queries={queries} />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Key metrics">
        <Kpi label="Total Users" icon={Users} value={count(users.data?.length)}>
          {users.data && plural(roles.user ?? 0, "attendee")}
        </Kpi>
        <Kpi label="Total Organizers" icon={Building2} value={users.data ? count(roles.organizer ?? 0) : "—"} />
        <Kpi label="Total Events" icon={Ticket} value={count(events.data?.length)} compact>
          {events.data && (
            <span className="flex h-[21px] items-center gap-1.5 rounded bg-zinc-100 px-2 font-medium text-zinc-700">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              {count(statuses.published ?? 0)} published
            </span>
          )}
        </Kpi>
        <Kpi label="Total Bookings" icon={Banknote} value={count(orders.data?.length)} />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Money">
        <Kpi label="Platform Earnings" icon={Wallet} value={inr(money.platform)} />
        <Kpi label="Organizer Balances" icon={Building2} value={inr(money.organizers)}>
          pending payout
        </Kpi>
        <Kpi label="Escrow" icon={HandCoins} value={inr(money.escrow)}>
          refunds in flight
        </Kpi>
        <Kpi label="Open Requests" icon={RefreshCcw} value={refunds.data && withdrawals.data ? count(refunds.data.length + openPayouts) : "—"}>
          {refunds.data && withdrawals.data && `${plural(refunds.data.length, "refund")}, ${plural(openPayouts, "payout")}`}
        </Kpi>
      </section>

      <QuickOps>
        <Link href={ORGANIZER_EVENT_REVIEW} className={QUICK_MAIN}>
          <MessageSquareText className="size-3.5" />
          Review Pending Events
          {events.data && <span className="ml-[3px] rounded-full bg-white px-[7px] text-[11px] font-semibold leading-4 text-brand-accent">{count(statuses.pending_approval ?? 0)}</span>}
        </Link>
        <Link href={ORGANIZER_USERS} className={QUICK}>
          <UserSearch className="size-3.5" /> Manage Users
        </Link>
        <Link href={ORGANIZER_BOOKINGS} className={QUICK}>
          <ReceiptText className="size-3.5" /> View Bookings
        </Link>
        <Link href={ORGANIZER_REFUNDS} className={QUICK}>
          <RefreshCcw className="size-3.5" /> Refund Requests
        </Link>
        <Link href={ORGANIZER_PAYOUTS} className={QUICK}>
          <HandCoins className="size-3.5" /> Payouts
        </Link>
      </QuickOps>

      <section className="grid grid-cols-1 gap-6 lg:mb-[22px] lg:grid-cols-[1fr_394px] lg:items-start">
        <div className={`${CARD} min-w-0 px-5 pb-5 pt-[19px] lg:min-h-[361px]`}>
          <div className="flex flex-col gap-3 border-b border-zinc-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className={CARD_HEAD}>Booking Activity</h2>
              <p className={CARD_SUB}>{plural(total, "booking")} in this period</p>
            </div>
            <div role="tablist" aria-label="Range" className="flex w-fit rounded border border-zinc-200 bg-zinc-100 p-0.5">
              {RANGES.map((r) => (
                <button key={r} type="button" role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={`h-[26px] rounded-sm px-2.5 text-xs cursor-pointer ${range === r ? "bg-brand-accent font-semibold text-white" : "text-zinc-500 hover:text-zinc-900"}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          {total ? <BookingActivityChart key={range} points={points} monthly={range === "1Y"} unit="bookings" /> : <EmptyChart label={orders.isPending ? "Loading…" : orders.isError ? "Booking activity couldn't be loaded." : "No bookings in this period."} />}
        </div>
        <EventOverview statuses={statuses} total={events.data ? events.data.length : null} />
      </section>

      <RecentOrders title="Recent Bookings" subtitle="Latest orders across the platform." rows={recent} pending={orders.isPending} failed={orders.isError} />
    </div>
  );
}

function OrganizerDashboard() {
  const kpis = useOrganizerKpis(true);
  const monthly = useMonthlySales(true);
  const balance = useOrganizerBalance(true);
  const recent = useRecentOrders(true);
  const events = useMyEvents(true);
  const queries = [kpis, monthly, balance, recent, events];
  const { refresh, refreshing } = useRefreshing(queries);

  const k = organizerKpis(kpis.data);
  const money = organizerBalance(balance.data);
  const points = useMemo(() => monthlySeries(monthly.data), [monthly.data]);
  const rows = useMemo(() => (recent.data?.results ?? []).slice(0, RECENT).map(toOrderRow), [recent.data]);
  const statuses = countBy(events.data, (e) => e.status);
  const totalSold = points.reduce((sum, p) => sum + p.bookings, 0);

  return (
    <div className="space-y-6 px-4 pb-10 pt-6 font-['Roboto',sans-serif] sm:px-6 sm:pb-[55px]">
      <Header onRefresh={refresh} refreshing={refreshing} />
      <SomeFailed queries={queries} />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Key metrics">
        <Kpi label="Total Revenue" icon={Banknote} value={inr(k.revenue)} />
        <Kpi label="Tickets Sold" icon={Ticket} value={count(k.tickets)} />
        <Kpi label="Total Events" icon={Users} value={count(k.events ?? events.data?.length)} compact>
          {k.upcoming !== null && (
            <span className="flex h-[21px] items-center gap-1.5 rounded bg-zinc-100 px-2 font-medium text-zinc-700">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              {count(k.upcoming)} upcoming
            </span>
          )}
        </Kpi>
        <Kpi label="Balance" icon={Wallet} value={inr(money.balance)}>
          {money.withdrawable !== null && <span>{inr(money.withdrawable)} withdrawable</span>}
        </Kpi>
      </section>

      <QuickOps>
        <Link href={ORGANIZER_NEW_EVENT} className={QUICK_MAIN}>
          <PlusCircle className="size-3.5" /> Create Event
        </Link>
        <Link href={ORGANIZER_BOOKINGS} className={QUICK}>
          <ReceiptText className="size-3.5" /> View Bookings
        </Link>
        <Link href={ORGANIZER_FINANCE} className={QUICK}>
          <Wallet className="size-3.5" /> Passbook
        </Link>
        <Link href={ORGANIZER_PAYOUTS} className={QUICK}>
          <HandCoins className="size-3.5" /> Payouts
        </Link>
      </QuickOps>

      <section className="grid grid-cols-1 gap-6 lg:mb-[22px] lg:grid-cols-[1fr_394px] lg:items-start">
        <div className={`${CARD} min-w-0 px-5 pb-5 pt-[19px] lg:min-h-[361px]`}>
          <div className="border-b border-zinc-100 pb-3">
            <h2 className={CARD_HEAD}>Monthly Ticket Sales</h2>
            <p className={CARD_SUB}>Tickets sold per month across your events</p>
          </div>
          {totalSold ? <BookingActivityChart points={points} monthly unit="tickets" /> : <EmptyChart label={monthly.isPending ? "Loading…" : monthly.isError ? "Ticket sales couldn't be loaded." : "No ticket sales yet."} />}
        </div>
        <EventOverview statuses={statuses} total={events.data ? events.data.length : null} />
      </section>

      <RecentOrders title="Recent Orders" subtitle="Latest orders for your events." rows={rows} pending={recent.isPending} failed={recent.isError} />
    </div>
  );
}

export function DashboardView() {
  return usePortalRole() === "admin" ? <AdminDashboard /> : <OrganizerDashboard />;
}

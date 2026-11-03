"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Building2,
  CalendarDays,
  CircleCheck,
  CircleEllipsis,
  CircleX,
  FilePen,
  FileSignature,
  History,
  Radio,
  ReceiptText,
  RefreshCcw,
  RefreshCw,
  ScrollText,
  Ticket,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import {
  bookingSeries,
  DATE_RANGE_LABEL,
  EVENT_OVERVIEW,
  KPIS,
  PENDING_REVIEW_COUNT,
  RECENT_ACTIVITY,
  type ActivityRow,
  type ActivityStatus,
  type BookingRange,
} from "@/data/organizerDashboard";
import { BookingActivityChart } from "./BookingActivityChart";

const CARD = "rounded-xl border border-zinc-200 bg-white";
const MONO = "font-mono";
// Thousands grouping as in the design (148,290), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");
const comingSoon = (label: string) => toast(`${label} is coming soon`);

const RANGES: BookingRange[] = ["7D", "30D", "90D", "1Y"];

function Kpi({ label, icon: Icon, value, children }: { label: string; icon: React.ElementType; value: string; children: React.ReactNode }) {
  return (
    <div className={`${CARD} px-3.5 pb-4 pt-4 sm:px-5 sm:pb-[18px] sm:pt-5`}>
      <div className="flex items-start justify-between gap-2">
        <span className="pt-1 text-[10px] font-semibold uppercase leading-4 tracking-[0.08em] text-zinc-600 sm:pt-2.5 sm:text-[11px]">{label}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#FFF1F2] sm:size-8">
          <Icon className="size-4 text-brand-accent" />
        </span>
      </div>
      <div className="mt-2.5 text-[22px] font-bold leading-7 tracking-tight text-black sm:mt-[13px] sm:text-[28px] sm:leading-8">{value}</div>
      <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-zinc-500 sm:mt-3 sm:text-xs">{children}</div>
    </div>
  );
}

/** Status colours are reserved for state and always ship with an icon and a label. */
const OVERVIEW_STYLE = {
  published: { icon: CircleCheck, iconCls: "text-emerald-600", bar: "bg-emerald-600", count: "text-zinc-900" },
  pending: { icon: CircleEllipsis, iconCls: "text-amber-500", bar: "bg-amber-500", count: "text-amber-600" },
  draft: { icon: FilePen, iconCls: "text-zinc-400", bar: "bg-zinc-400", count: "text-zinc-900" },
  rejected: { icon: CircleX, iconCls: "text-rose-500", bar: "bg-rose-500", count: "text-rose-600" },
} as const;

const STATUS_BADGE: Record<ActivityStatus, { label: string; cls: string; dot: string }> = {
  pending: { label: "Pending Review", cls: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  completed: { label: "Completed", cls: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  monitored: { label: "Monitored", cls: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  suspended: { label: "Suspended", cls: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  active: { label: "Active", cls: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
};

const ACTIVITY_ICON: Record<ActivityRow["kind"], { icon: React.ElementType; cls: string }> = {
  kyc: { icon: FileSignature, cls: "border-amber-200 bg-amber-50 text-amber-600" },
  approved: { icon: BadgeCheck, cls: "border-emerald-200 bg-emerald-50 text-emerald-600" },
  ingress: { icon: Radio, cls: "border-sky-200 bg-sky-50 text-sky-600" },
  refund: { icon: RefreshCcw, cls: "border-emerald-200 bg-emerald-50 text-emerald-600" },
  suspended: { icon: Ban, cls: "border-rose-200 bg-rose-50 text-rose-600" },
  profile: { icon: Building2, cls: "border-zinc-200 bg-zinc-50 text-zinc-600" },
};

export function DashboardView() {
  const [range, setRange] = useState<BookingRange>("30D");
  const points = useMemo(() => bookingSeries(range), [range]);
  const avg = Math.round(points.reduce((s, p) => s + p.bookings, 0) / points.length);
  const peak = points.reduce((best, p) => (p.bookings > best.bookings ? p : best), points[0]!);
  const peakWhen = peak.note
    ? `on ${peak.note.replace(/ Gala$/, "")} weekend`
    : range === "1Y"
      ? `in ${new Date(`${peak.date}-01`).toLocaleDateString("en-GB", { month: "long" })}`
      : `on ${new Date(peak.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  return (
    <div className="space-y-6 px-4 pb-10 pt-6 font-['Roboto',sans-serif] sm:px-6 sm:pb-14">
      {/* Header */}
      <section className={`${CARD} flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:py-[18px]`}>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[26px] font-bold leading-8 tracking-tight text-black sm:text-[28px]">Dashboard</h1>
            <span className="rounded border border-zinc-200 bg-zinc-100 px-2 py-1 text-[11px] font-medium leading-3 text-zinc-600">
              Illustrative Sample Data
            </span>
          </div>
          <p className="mt-2 text-sm text-zinc-600 sm:text-[15px]">Monitor platform activity and manage Tixoza operations.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-800 sm:flex-none">
            <CalendarDays className="size-4 shrink-0 text-zinc-500" />
            <span className="truncate">{DATE_RANGE_LABEL}</span>
            <span className="ml-1 hidden text-[11px] text-zinc-400 sm:inline">Sample</span>
          </span>
          <button
            type="button"
            onClick={() => toast("Dashboard is up to date", { description: "Sample data doesn't change until the APIs are connected." })}
            className="grid size-8 shrink-0 place-items-center rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
            aria-label="Refresh"
          >
            <RefreshCw className="size-4" />
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Key metrics">
        <Kpi label="Total Users" icon={Users} value={fmt(KPIS.users.value)}>
          <span className="flex items-center gap-0.5 font-medium text-emerald-600">
            <TrendingUp className="size-3.5" />+{KPIS.users.growth}%
          </span>
          vs last month
        </Kpi>
        <Kpi label="Total Organizers" icon={Building2} value={fmt(KPIS.organizers.value)}>
          <span className="font-medium text-brand-accent">+{KPIS.organizers.onboardedThisWeek}</span>
          onboarded this week
        </Kpi>
        <Kpi label="Total Events" icon={Ticket} value={fmt(KPIS.events.value)}>
          <span className="-my-1 flex items-center gap-1.5 rounded bg-zinc-100 px-2 py-1 font-medium text-zinc-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            {fmt(KPIS.events.live)} currently live
          </span>
        </Kpi>
        <Kpi label="Total Bookings" icon={Wallet} value={fmt(KPIS.bookings.value)}>
          <span className="font-medium text-brand-accent">{KPIS.bookings.grossVolume}</span>
          gross ticket vol.
        </Kpi>
      </section>

      {/* Quick ops */}
      <section className={`${CARD} flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:py-[14px]`}>
        <span className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-600">
          <span className="h-3.5 w-1 rounded-full bg-brand-accent" />
          Quick Ops
        </span>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => comingSoon("Event review")}
            className="flex h-8 items-center gap-2 rounded-md bg-brand-accent px-3.5 text-sm font-medium text-white hover:bg-[#b23546] cursor-pointer"
          >
            <ScrollText className="size-4" />
            Review Pending Events
            <span className="rounded-full bg-white px-1.5 text-[11px] font-semibold leading-4 text-brand-accent">{PENDING_REVIEW_COUNT}</span>
          </button>
          <button
            type="button"
            onClick={() => comingSoon("User management")}
            className="flex h-8 items-center gap-2 rounded-md border border-zinc-200 bg-white px-3.5 text-sm text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <UserCog className="size-4" /> Manage Users
          </button>
          <button
            type="button"
            onClick={() => comingSoon("Bookings")}
            className="flex h-8 items-center gap-2 rounded-md border border-zinc-200 bg-white px-3.5 text-sm text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <ReceiptText className="size-4" /> View Bookings
          </button>
        </div>
      </section>

      {/* Chart + overview */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_394px]">
        <div className={`${CARD} px-5 pb-5 pt-5 sm:pt-[22px]`}>
          <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-black">Booking Activity</h2>
              <p className="mt-1.5 text-[13px] text-zinc-600">
                Avg. {fmt(avg)} daily bookings • Peak: {fmt(peak.bookings)} tickets {peakWhen}
              </p>
            </div>
            <div role="tablist" aria-label="Range" className="flex w-fit rounded-md border border-zinc-200 bg-zinc-50 p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={range === r}
                  onClick={() => setRange(r)}
                  className={`h-[26px] rounded px-2.5 text-xs cursor-pointer ${
                    range === r ? "bg-brand-accent font-medium text-white" : "text-zinc-500 hover:text-zinc-900"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <div className="pt-4">
            <BookingActivityChart key={range} points={points} range={range} />
          </div>
        </div>

        <div className={`${CARD} flex flex-col px-5 pb-5 pt-5 sm:pt-[22px]`}>
          <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-black">Event Overview</h2>
              <p className="mt-1.5 text-[13px] text-zinc-600">Lifecycle distribution across active catalog.</p>
            </div>
            <span className="shrink-0 rounded bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-600">
              {fmt(EVENT_OVERVIEW.total)} Total
            </span>
          </div>
          <ul className="mt-4 space-y-[22px]">
            {EVENT_OVERVIEW.rows.map((row) => {
              const s = OVERVIEW_STYLE[row.key];
              const pct = (row.count / EVENT_OVERVIEW.total) * 100;
              return (
                <li key={row.key}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm text-zinc-900">
                      <s.icon className={`size-4 ${s.iconCls}`} />
                      {row.label}
                      {row.key === "pending" && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-3 text-amber-700">
                          Action Req.
                        </span>
                      )}
                    </span>
                    <span className={`${MONO} text-sm`}>
                      <b className={s.count}>{fmt(row.count)}</b>{" "}
                      <span className="text-[12px] text-zinc-400">({pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100" role="presentation">
                    <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${Math.max(pct, 1.5)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => comingSoon("Events catalog")}
            className="mt-8 flex h-[38px] items-center justify-between rounded-md border border-zinc-200 px-4 text-sm font-medium text-brand-accent hover:bg-[#FFF1F2] cursor-pointer lg:mt-auto"
          >
            View All Events Catalog <ArrowRight className="size-4" />
          </button>
        </div>
      </section>

      {/* Recent activity */}
      <section className={`${CARD} overflow-hidden`}>
        <div className="flex flex-col gap-2 px-5 pb-5 pt-5 sm:flex-row sm:items-start sm:justify-between sm:pt-[22px]">
          <div>
            <h2 className="text-base font-semibold text-black">Recent Platform Activity</h2>
            <p className="mt-1.5 text-[13px] text-zinc-600">Real-time ledger events across user, organizer, and access gateways.</p>
          </div>
          <button
            type="button"
            onClick={() => comingSoon("Audit log")}
            className="flex items-center gap-1.5 pt-1 text-sm font-medium text-brand-accent hover:underline cursor-pointer"
          >
            <History className="size-4" /> View Audit Log
          </button>
        </div>

        <div className="hidden grid-cols-[1fr_199px_230px_181px] border-y border-zinc-100 bg-[#FBFBFB] px-5 py-[14px] text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-600 md:grid">
          <span>Activity</span>
          <span>Related Entity</span>
          <span>Date / Time</span>
          <span>Status</span>
        </div>
        <ul className="border-t border-zinc-100 md:border-t-0">
          {RECENT_ACTIVITY.map((a) => {
            const ic = ACTIVITY_ICON[a.kind];
            const badge = STATUS_BADGE[a.status];
            return (
              <li
                key={a.id}
                className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 border-b border-zinc-100 px-5 py-4 last:border-b-0 md:grid-cols-[1fr_199px_230px_181px] md:items-center md:gap-0 md:py-[14px]"
              >
                <div className="contents md:flex md:items-center md:gap-3">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-md border ${ic.cls}`}>
                    <ic.icon className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-black">{a.title}</div>
                    <div className="mt-0.5 text-xs text-zinc-500">{a.subtitle}</div>
                  </div>
                </div>
                <div className="col-start-2 flex flex-wrap items-center gap-2 md:contents">
                  <span className={`${MONO} w-fit rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-600`}>{a.entity}</span>
                  <span className="text-xs text-zinc-600 md:text-sm">{a.when}</span>
                  <span className={`flex w-fit items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                    <span className={`size-1.5 rounded-full ${badge.dot}`} />
                    {badge.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Ban,
  Banknote,
  Building2,
  CalendarDays,
  CircleCheck,
  CircleEllipsis,
  CircleX,
  History,
  IdCardLanyard,
  MessageSquareText,
  PartyPopper,
  Radio,
  ReceiptText,
  RefreshCcw,
  Ticket,
  TrendingUp,
  UserSearch,
  Users,
} from "lucide-react";
import {
  AVG_DAILY_BOOKINGS_30D,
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
const MONO = "font-['Roboto_Mono',monospace]";
const CARD_HEAD = "text-base font-semibold leading-6 text-black";
const CARD_SUB = "mt-[3px] text-[13px] leading-5 text-[#6C6C6C]";
const TABLE_COLS = "md:grid-cols-[1fr_200px_229px_181px]";
// Thousands grouping as in the design (148,290), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");
const comingSoon = (label: string) => toast(`${label} is coming soon`);

const RANGES: BookingRange[] = ["7D", "30D", "90D", "1Y"];

function Kpi({
  label,
  icon: Icon,
  value,
  compact,
  children,
}: {
  label: string;
  icon: React.ElementType;
  value: string;
  /** Sits the value higher to leave room for a pill underneath. */
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`${CARD} px-3.5 py-4 sm:px-5 sm:pb-[21px] sm:pt-5`}>
      <div className="flex items-start justify-between gap-2">
        <span className="pt-1 text-[10px] font-semibold uppercase leading-4 tracking-[0.06em] text-[#6C6C6C] sm:pt-[7px] sm:text-[11px]">{label}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-[#FFF1F2] sm:size-8">
          <Icon className="size-4 text-brand-accent" />
        </span>
      </div>
      <div className={`text-[22px] font-bold leading-7 tracking-tight text-black sm:text-[28px] sm:leading-8 ${compact ? "mt-2.5" : "mt-2.5 sm:mt-3.5"}`}>
        {value}
      </div>
      <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-[#6C6C6C] sm:text-xs ${compact ? "mt-2" : "mt-2 sm:mt-[9px]"}`}>{children}</div>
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
const OVERVIEW_STYLE = {
  published: { icon: CircleCheck, iconCls: "text-emerald-600", bar: "bg-emerald-600", count: "text-zinc-900", minBar: 0 },
  pending: { icon: CircleEllipsis, iconCls: "text-amber-600", bar: "bg-amber-500", count: "text-amber-700", minBar: 12 },
  draft: { icon: DraftIcon, iconCls: "text-zinc-400", bar: "bg-zinc-400", count: "text-zinc-900", minBar: 0 },
  rejected: { icon: CircleX, iconCls: "text-rose-600", bar: "bg-rose-500", count: "text-rose-700", minBar: 0 },
} as const;

const STATUS_BADGE: Record<ActivityStatus, { label: string; cls: string; dot: string }> = {
  pending: { label: "Pending Review", cls: "border-amber-200 bg-amber-50 text-amber-800", dot: "bg-amber-600" },
  completed: { label: "Completed", cls: "border-emerald-200 bg-emerald-50 text-emerald-800", dot: "bg-emerald-600" },
  monitored: { label: "Monitored", cls: "border-sky-200 bg-sky-50 text-sky-800", dot: "bg-sky-600" },
  suspended: { label: "Suspended", cls: "border-rose-200 bg-rose-50 text-rose-800", dot: "bg-rose-600" },
  active: { label: "Active", cls: "border-emerald-200 bg-emerald-50 text-emerald-800", dot: "bg-emerald-600" },
};

const ACTIVITY_ICON: Record<ActivityRow["kind"], { icon: React.ElementType; cls: string }> = {
  kyc: { icon: IdCardLanyard, cls: "border-amber-200 bg-amber-50 text-amber-700" },
  approved: { icon: PartyPopper, cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  ingress: { icon: Radio, cls: "border-sky-200 bg-sky-50 text-sky-700" },
  refund: { icon: RefreshCcw, cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  suspended: { icon: Ban, cls: "border-rose-200 bg-rose-50 text-rose-700" },
  profile: { icon: Building2, cls: "border-zinc-200 bg-zinc-50 text-zinc-700" },
};

export function DashboardView() {
  const [range, setRange] = useState<BookingRange>("30D");
  const points = useMemo(() => bookingSeries(range), [range]);
  const avg = range === "30D" ? AVG_DAILY_BOOKINGS_30D : Math.round(points.reduce((s, p) => s + p.bookings, 0) / points.length);
  const peak = points.reduce((best, p) => (p.bookings > best.bookings ? p : best), points[0]!);
  const peakWhen = peak.note
    ? `on ${peak.note.replace(/ Gala$/, "")} weekend`
    : range === "1Y"
      ? `in ${new Date(`${peak.date}-01`).toLocaleDateString("en-GB", { month: "long" })}`
      : `on ${new Date(peak.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  return (
    <div className="space-y-6 px-4 pb-10 pt-6 font-['Roboto',sans-serif] sm:px-6 sm:pb-[55px]">
      {/* Header */}
      <section className={`${CARD} flex flex-col gap-4 px-5 py-5 sm:h-[100px] sm:flex-row sm:items-center sm:justify-between sm:py-0`}>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[26px] font-bold leading-8 tracking-tight text-black">Dashboard</h1>
            <span className="rounded border border-zinc-200 bg-zinc-100 px-[9px] py-[5px] text-[11px] font-medium leading-3 tracking-[0.02em] text-zinc-600">
              Illustrative Sample Data
            </span>
          </div>
          <p className="mt-[5px] text-sm leading-5 text-[#6C6C6C]">Monitor platform activity and manage Tixoza operations.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex h-[34px] min-w-0 flex-1 items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-[13px] text-zinc-900 sm:flex-none">
            <CalendarDays className="size-3.5 shrink-0 text-zinc-500" />
            <span className="truncate">{DATE_RANGE_LABEL}</span>
            <span className="ml-1.5 hidden text-[11px] text-zinc-400 sm:inline">Sample</span>
          </span>
          <button
            type="button"
            onClick={() => toast("Dashboard is up to date", { description: "Sample data doesn't change until the APIs are connected." })}
            className="grid size-8 shrink-0 place-items-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-50 cursor-pointer"
            aria-label="Refresh"
          >
            <RefreshCcw className="size-3.5" />
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label="Key metrics">
        <Kpi label="Total Users" icon={Users} value={fmt(KPIS.users.value)}>
          <span className="flex items-center gap-0.5 font-semibold text-emerald-700">
            <TrendingUp className="size-3.5" />+{KPIS.users.growth}%
          </span>
          vs last month
        </Kpi>
        <Kpi label="Total Organizers" icon={Building2} value={fmt(KPIS.organizers.value)}>
          <span className="text-[13px] font-semibold leading-4 text-brand-accent">+{KPIS.organizers.onboardedThisWeek}</span>
          onboarded this week
        </Kpi>
        <Kpi label="Total Events" icon={Ticket} value={fmt(KPIS.events.value)} compact>
          <span className="flex h-[21px] items-center gap-1.5 rounded bg-zinc-100 px-2 font-medium text-zinc-700">
            <span className="size-1.5 rounded-full bg-emerald-600" />
            {fmt(KPIS.events.live)} currently live
          </span>
        </Kpi>
        <Kpi label="Total Bookings" icon={Banknote} value={fmt(KPIS.bookings.value)}>
          <span className="font-semibold text-brand-accent">{KPIS.bookings.grossVolume}</span>
          gross ticket vol.
        </Kpi>
      </section>

      {/* Quick ops */}
      <section className={`${CARD} flex flex-col gap-3 px-5 py-4 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:py-0`}>
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#6C6C6C]">
          <span className="h-3.5 w-1.5 rounded-sm bg-brand-accent" />
          Quick Ops
        </span>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => comingSoon("Event review")}
            className="flex h-8 items-center gap-[7px] rounded bg-brand-accent px-3.5 text-[13px] font-medium text-white hover:bg-[#b23546] cursor-pointer"
          >
            <MessageSquareText className="size-3.5" />
            Review Pending Events
            <span className="ml-[3px] rounded-full bg-white px-[7px] text-[11px] font-semibold leading-4 text-brand-accent">{PENDING_REVIEW_COUNT}</span>
          </button>
          <button
            type="button"
            onClick={() => comingSoon("User management")}
            className="flex h-8 items-center gap-1.5 rounded border border-zinc-200 bg-white px-[13px] text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <UserSearch className="size-3.5" /> Manage Users
          </button>
          <button
            type="button"
            onClick={() => comingSoon("Bookings")}
            className="flex h-8 items-center gap-1.5 rounded border border-zinc-200 bg-white px-[13px] text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <ReceiptText className="size-3.5" /> View Bookings
          </button>
        </div>
      </section>

      {/* Chart + overview */}
      <section className="grid grid-cols-1 gap-6 lg:mb-[22px] lg:grid-cols-[1fr_394px] lg:items-start">
        <div className={`${CARD} px-5 pb-5 pt-[19px] lg:h-[361px]`}>
          <div className="flex flex-col gap-3 border-b border-zinc-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className={CARD_HEAD}>Booking Activity</h2>
              <p className={CARD_SUB}>
                Avg. {fmt(avg)} daily bookings • Peak: {fmt(peak.bookings)} tickets {peakWhen}
              </p>
            </div>
            <div role="tablist" aria-label="Range" className="flex w-fit rounded border border-zinc-200 bg-zinc-100 p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={range === r}
                  onClick={() => setRange(r)}
                  className={`h-[26px] rounded-sm px-2.5 text-xs cursor-pointer ${
                    range === r ? "bg-brand-accent font-semibold text-white" : "text-zinc-500 hover:text-zinc-900"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <BookingActivityChart key={range} points={points} range={range} />
        </div>

        <div className={`${CARD} flex flex-col px-5 pb-5 pt-[19px]`}>
          <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-3">
            <div>
              <h2 className={CARD_HEAD}>Event Overview</h2>
              <p className={CARD_SUB}>Lifecycle distribution across active catalog.</p>
            </div>
            <span className="shrink-0 rounded bg-zinc-100 px-2 py-1 text-[11px] font-medium leading-[13px] text-zinc-600">
              {fmt(EVENT_OVERVIEW.total)} Total
            </span>
          </div>
          <ul className="mt-4 space-y-4">
            {EVENT_OVERVIEW.rows.map((row) => {
              const s = OVERVIEW_STYLE[row.key];
              const pct = (row.count / EVENT_OVERVIEW.total) * 100;
              return (
                <li key={row.key}>
                  <div className="flex h-5 items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[13px] font-medium text-zinc-900">
                      <s.icon className={`size-3.5 ${s.iconCls}`} />
                      {row.label}
                      {row.key === "pending" && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-3 text-amber-800">
                          Action Req.
                        </span>
                      )}
                    </span>
                    <span className={`${MONO} text-[13px]`}>
                      <b className={`font-bold ${s.count}`}>{fmt(row.count)}</b>{" "}
                      <span className="text-xs text-zinc-400">({pct.toFixed(1)}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100" role="presentation">
                    <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${Math.max(pct, s.minBar)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => comingSoon("Events catalog")}
            className="mt-8 flex h-[38px] items-center justify-between rounded border border-zinc-200 bg-zinc-50 px-3.5 text-[13px] font-medium text-brand-accent hover:bg-[#FFF1F2] cursor-pointer"
          >
            View All Events Catalog <ArrowRight className="size-3.5" />
          </button>
        </div>
      </section>

      {/* Recent activity */}
      <section className={`${CARD} overflow-hidden`}>
        <div className="flex flex-col gap-2 px-5 pb-5 pt-[19px] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className={CARD_HEAD}>Recent Platform Activity</h2>
            <p className="mt-0.5 text-[13px] leading-5 text-[#6C6C6C]">Real-time ledger events across user, organizer, and access gateways.</p>
          </div>
          <button
            type="button"
            onClick={() => comingSoon("Audit log")}
            className="flex items-center gap-1.5 text-[13px] font-medium text-brand-accent hover:underline cursor-pointer"
          >
            <History className="size-3.5" /> View Audit Log
          </button>
        </div>

        <div className={`hidden h-11 items-center border-y-2 border-[#F1F1F3] bg-[#FBFBFB] px-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6C6C6C] md:grid ${TABLE_COLS}`}>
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
                className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 border-b-2 border-[#F1F1F3] px-5 py-4 last:border-b-0 md:h-[68px] md:items-center md:gap-0 md:py-0 md:first:h-[67px] md:last:h-[67px] ${TABLE_COLS}`}
              >
                <div className="contents md:flex md:items-center md:gap-3">
                  <span className={`grid size-7 shrink-0 place-items-center rounded-md border ${ic.cls}`}>
                    <ic.icon className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium leading-5 text-black">{a.title}</div>
                    <div className="mt-0.5 text-xs leading-4 text-[#6C6C6C]">{a.subtitle}</div>
                  </div>
                </div>
                <div className="col-start-2 flex flex-wrap items-center gap-2 md:contents">
                  <span className={`${MONO} w-fit rounded border border-zinc-200 bg-zinc-100 px-2 text-xs leading-[18px] text-zinc-600`}>{a.entity}</span>
                  <span className="text-xs text-[#6C6C6C] md:text-[13px]">{a.when}</span>
                  <span className={`flex h-[23px] w-fit items-center gap-1.5 rounded border px-2 text-[11px] font-semibold ${badge.cls}`}>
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

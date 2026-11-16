"use client";

// Screen 01 body: monthly ticket sales, performance metrics and the next three events.
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarDays, CalendarX2, IndianRupee, Star, Users } from "lucide-react";
import { organizerDashboardTab, organizerEvent } from "@/lib/organizer";
import {
  chartYears,
  performanceMetrics,
  upcomingEvents,
  useEventsSold,
  useMonthlySales,
  useMyEvents,
  useOrganizerKpis,
  yearSeries,
  type DashboardEvent,
  type MonthPoint,
} from "@/lib/organizer-flow/dashboard";
import { Card, CardHeader, cx, EmptyState, ErrorState, ProgressBar, Skeleton, StatusBadge } from "../ui/kit";
import { Select } from "../ui/form";
import { formatDate, formatINR } from "../ui/format";

const LINE = "#C73F50";

function MonthlySalesCard() {
  const sales = useMonthlySales();
  const years = useMemo(() => chartYears(sales.data), [sales.data]);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const points = useMemo(() => yearSeries(sales.data, year), [sales.data, year]);
  const max = Math.max(...points.map((p) => p.tickets), 0);
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;

  return (
    <Card className="min-w-0 p-6">
      <CardHeader
        title="Monthly Ticket Sales"
        subtitle="Tickets sold per month across all events"
        action={
          <Select
            aria-label="Year"
            className="w-[110px]"
            value={String(year)}
            onChange={(e) => setYear(Number(e.target.value))}
            options={years.map((y) => ({ value: String(y), label: String(y) }))}
          />
        }
      />
      <div className="mt-4 h-[272px]">
        {sales.isPending ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : sales.isError ? (
          <ErrorState error={sales.error} onRetry={() => void sales.refetch()} />
        ) : (
          <div className="h-full w-full" role="img" aria-label={`Tickets sold per month in ${year}: ${points.map((p) => `${p.month} ${p.tickets}`).join(", ")}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 6, right: 18, bottom: 0, left: -18 }}>
                <defs>
                  <linearGradient id="org-monthly-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={LINE} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={LINE} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#F1F1F3" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={7} interval="preserveStartEnd" minTickGap={2} tick={{ fontSize: 11, fill: "#A1A1AA" }} padding={{ left: 22, right: 0 }} />
                <YAxis domain={[0, top]} tickCount={5} allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#A1A1AA" }} />
                <Tooltip
                  cursor={{ stroke: "#E4E4E7", strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    const p = active && (payload?.[0]?.payload as MonthPoint | undefined);
                    return p ? (
                      <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md">
                        <div className="text-body">
                          {p.month} {year}
                        </div>
                        <div className="font-semibold text-ink">{p.tickets.toLocaleString("en-IN")} tickets</div>
                      </div>
                    ) : null;
                  }}
                />
                <Area
                  type="linear"
                  dataKey="tickets"
                  stroke={LINE}
                  strokeWidth={2}
                  fill="url(#org-monthly-fill)"
                  isAnimationActive={false}
                  dot={{ r: 4, fill: "#fff", stroke: LINE, strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: LINE, stroke: "#fff", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
}

function MetricRow({ icon: Icon, tone, value, label, loading }: { icon: React.ElementType; tone: string; value: React.ReactNode; label: string; loading: boolean }) {
  return (
    <div className="flex items-center gap-[18px] rounded-xl border border-line bg-page px-[18px] py-[14px]">
      <span className={cx("grid size-10 shrink-0 place-items-center rounded-full", tone)}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="text-xl font-bold leading-7 text-ink">{loading ? <Skeleton className="my-1 h-5 w-14" /> : value}</div>
        <div className="text-[13px] leading-5 text-[#52525B]">{label}</div>
      </div>
    </div>
  );
}

function PerformanceCard() {
  const kpis = useOrganizerKpis();
  const events = useMyEvents();
  const m = performanceMetrics(kpis.data, events.data);
  const loading = kpis.isPending || events.isPending;
  return (
    <Card className="p-6">
      <CardHeader title="Performance Metrics" subtitle="Averages across your events" />
      <div className="mt-[13px] space-y-4">
        <MetricRow icon={IndianRupee} tone="bg-[#ECFDF5] text-[#059669]" value={formatINR(m.avgRevenue, { whole: true })} label="Average Event Revenue" loading={loading} />
        <MetricRow
          icon={Users}
          tone="bg-[#EFF6FF] text-[#2563EB]"
          value={m.attendanceRate === null ? "—" : `${m.attendanceRate.toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`}
          label="Average Attendance Rate"
          loading={loading}
        />
        <MetricRow
          icon={Star}
          tone="bg-[#FFFBEB] text-[#D97706]"
          value={m.avgRating === null ? <span title="Not available yet">—</span> : `${m.avgRating.toFixed(1)}★`}
          label="Average Event Rating"
          loading={false}
        />
      </div>
    </Card>
  );
}

function UpcomingCard({ event, sold }: { event: DashboardEvent; sold: number | null }) {
  const pct = sold !== null && event.capacity ? (sold / event.capacity) * 100 : null;
  const place = event.city || event.venue;
  return (
    <Link href={organizerEvent(event.id)} className="group block rounded-xl border border-line bg-white p-[14px] transition-shadow hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)]">
      <div className="aspect-[356/150] overflow-hidden rounded-lg bg-blush">
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- API images come from any host
          <img src={event.image} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="size-full bg-[linear-gradient(90deg,#421824_0%,#C73F50_100%)]" aria-hidden="true" />
        )}
      </div>
      <StatusBadge status={event.displayStatus} className="mt-3" />
      <h3 className="mt-2 truncate text-[15px] font-bold leading-6 text-ink">{event.name}</h3>
      <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-body">
        <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{[formatDate(event.startAt), place].filter(Boolean).join(" · ")}</span>
      </p>
      {pct !== null && <ProgressBar value={pct} label={`${sold} of ${event.capacity} tickets sold`} className="mt-3" />}
    </Link>
  );
}

function UpcomingEvents() {
  const events = useMyEvents();
  const list = useMemo(() => upcomingEvents(events.data), [events.data]);
  const sold = useEventsSold(list.map((e) => e.id));
  return (
    <Card className="mt-7 p-6">
      <CardHeader
        title="Upcoming Events"
        subtitle="Your next scheduled events"
        action={
          <Link href={organizerDashboardTab("events")} className="mr-2.5 mt-2.5 text-sm font-semibold text-brand-accent hover:underline">
            View all events
          </Link>
        }
      />
      <div className="mt-4">
        {events.isPending ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-[282px] rounded-xl" />
            ))}
          </div>
        ) : events.isError ? (
          <ErrorState error={events.error} onRetry={() => void events.refetch()} />
        ) : list.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {list.map((e) => (
              <UpcomingCard key={e.id} event={e} sold={sold[e.id] ?? null} />
            ))}
          </div>
        ) : (
          <EmptyState icon={CalendarX2} title="No upcoming events" text="Published and pending events with a future date will show up here." className="py-10" />
        )}
      </div>
    </Card>
  );
}

export function OverviewTab() {
  return (
    <>
      <div className="grid gap-[26px] lg:grid-cols-[minmax(0,759fr)_minmax(0,454fr)]">
        <MonthlySalesCard />
        <PerformanceCard />
      </div>
      <UpcomingEvents />
    </>
  );
}

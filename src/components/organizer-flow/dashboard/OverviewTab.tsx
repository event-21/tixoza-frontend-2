"use client";

// Screen 01 body: monthly ticket sales, performance metrics and the next three events.
import React, { useMemo, useState, useSyncExternalStore } from "react";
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

/** Below Tailwind's `sm` (640px): the chart switches to one-letter months so all twelve fit. */
const PHONE_QUERY = "(max-width: 639px)";
function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(PHONE_QUERY);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

function MonthlySalesCard() {
  const sales = useMonthlySales();
  const years = useMemo(() => chartYears(sales.data), [sales.data]);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const points = useMemo(() => yearSeries(sales.data, year), [sales.data, year]);
  const max = Math.max(...points.map((p) => p.tickets), 0);
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  // Even steps (0, 12, 24, 36, 48): left to itself the axis picked 0, 15, 30, 48.
  const yTicks = [0, top / 4, top / 2, (top * 3) / 4, top];
  const phone = useIsPhone();

  return (
    <Card className="min-w-0 p-4 sm:p-6">
      {/* Own header row so the year picker stays beside the title on phones instead of wrapping under it. */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold leading-6 text-ink sm:text-lg">Monthly Ticket Sales</h2>
          <p className="mt-0.5 text-xs leading-4 text-body sm:text-[13px] sm:leading-5">Tickets sold per month across all events</p>
        </div>
        <Select
          aria-label="Year"
          className="w-[92px] shrink-0 sm:w-[110px]"
          value={String(year)}
          onChange={(e) => setYear(Number(e.target.value))}
          options={years.map((y) => ({ value: String(y), label: String(y) }))}
        />
      </div>
      <div className="mt-3 h-[200px] sm:mt-4 sm:h-[272px]">
        {sales.isPending ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : sales.isError ? (
          <ErrorState error={sales.error} onRetry={() => void sales.refetch()} />
        ) : (
          <div className="h-full w-full" role="img" aria-label={`Tickets sold per month in ${year}: ${points.map((p) => `${p.month} ${p.tickets}`).join(", ")}`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 6, right: phone ? 6 : 18, bottom: 0, left: phone ? -24 : -18 }}>
                <defs>
                  <linearGradient id="org-monthly-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={LINE} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={LINE} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--color-hex-f1f1f3)" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={7}
                  // Phones: J F M A … so every month gets a label instead of a crowded, skipping row.
                  interval={phone ? 0 : "preserveStartEnd"}
                  minTickGap={phone ? 0 : 2}
                  tickFormatter={phone ? (m: string) => m.charAt(0) : undefined}
                  tick={{ fontSize: 11, fill: "var(--color-hint)" }}
                  padding={{ left: phone ? 10 : 22, right: phone ? 4 : 0 }}
                />
                <YAxis domain={[0, top]} ticks={yTicks} allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-hint)" }} />
                <Tooltip
                  cursor={{ stroke: "var(--color-line-neutral)", strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    const p = active && (payload?.[0]?.payload as MonthPoint | undefined);
                    return p ? (
                      <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md">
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
                  dot={{ r: 4, fill: "var(--color-surface)", stroke: LINE, strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: LINE, stroke: "var(--color-surface)", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Card>
  );
}

/** Three tiles side by side below `lg` (the card is full width there); a stacked list in the desktop sidebar. */
function MetricRow({
  icon: Icon,
  tone,
  value,
  title,
  label,
  short,
  loading,
}: {
  icon: React.ElementType;
  tone: string;
  value: React.ReactNode;
  title?: string;
  label: string;
  /** Phone label: the card subtitle already says these are averages. */
  short: string;
  loading: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-2 rounded-xl border border-line bg-page p-3 lg:flex-row lg:items-center lg:gap-[18px] lg:px-[18px] lg:py-[14px]">
      <span className={cx("grid size-8 shrink-0 place-items-center rounded-full lg:size-10", tone)}>
        <Icon className="size-4 lg:size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 max-w-full">
        <div title={title} className="truncate text-base font-bold leading-6 text-ink sm:text-lg lg:text-xl lg:leading-7">
          {loading ? <Skeleton className="my-1 h-5 w-12 lg:w-14" /> : value}
        </div>
        <div className="text-xs leading-4 text-hex-52525b lg:text-[13px] lg:leading-5">
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </div>
      </div>
    </div>
  );
}

/** "₹12.3L" / "₹1.2Cr" from one lakh up, so the amount fits a third of a phone screen; smaller amounts stay exact. */
function compactINR(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value) || Math.abs(value) < 100_000) return formatINR(value, { whole: true });
  const [div, unit] = Math.abs(value) >= 10_000_000 ? [10_000_000, "Cr"] : [100_000, "L"];
  return `₹${(value / div).toLocaleString("en-IN", { maximumFractionDigits: 1 })}${unit}`;
}

function PerformanceCard() {
  const kpis = useOrganizerKpis();
  const events = useMyEvents();
  const m = performanceMetrics(kpis.data, events.data);
  const loading = kpis.isPending || events.isPending;
  return (
    <Card className="p-4 sm:p-6">
      <CardHeader title="Performance Metrics" subtitle="Averages across your events" />
      <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-[13px] sm:gap-3 lg:grid-cols-1 lg:gap-4">
        <MetricRow
          icon={IndianRupee}
          tone="bg-hex-ecfdf5 text-hex-059669"
          value={compactINR(m.avgRevenue)}
          title={formatINR(m.avgRevenue, { whole: true })}
          label="Average Event Revenue"
          short="Revenue"
          loading={loading}
        />
        <MetricRow
          icon={Users}
          tone="bg-hex-eff6ff text-hex-2563eb"
          value={m.attendanceRate === null ? "—" : `${m.attendanceRate.toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`}
          label="Average Attendance Rate"
          short="Attendance"
          loading={loading}
        />
        <MetricRow
          icon={Star}
          tone="bg-hex-fffbeb text-hex-d97706"
          value={m.avgRating === null ? <span title="No reviews yet">—</span> : `${m.avgRating.toFixed(1)}★`}
          label="Average Event Rating"
          short="Rating"
          loading={loading}
        />
      </div>
    </Card>
  );
}

function UpcomingCard({ event, sold }: { event: DashboardEvent; sold: number | null }) {
  const pct = sold !== null && event.capacity ? (sold / event.capacity) * 100 : null;
  const place = event.city || event.venue;
  return (
    <Link href={organizerEvent(event.id)} className="group block rounded-xl border border-line bg-surface p-[14px] transition-shadow hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)]">
      <div className="aspect-[356/150] overflow-hidden rounded-lg bg-blush">
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- API images come from any host
          <img src={event.image} alt="" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="size-full bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" aria-hidden="true" />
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
          <Link href={organizerDashboardTab("events")} className="relative mr-2.5 mt-2.5 text-sm before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] font-semibold text-brand-accent hover:underline">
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

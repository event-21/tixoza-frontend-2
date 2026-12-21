"use client";

// Event Detail → Overview (design 06): daily sales for the last 7 or 30 days, and page traffic.
import React, { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardHeader, ErrorState, MetricTile, Skeleton } from "@/components/organizer-flow/ui/kit";
import { Select } from "@/components/organizer-flow/ui/form";
import { formatCount, formatINR } from "@/components/organizer-flow/ui/format";
import { istDay, lastDays, useEventSalesTrend, type EventDetailData } from "@/lib/organizer-flow/event";

const RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
];

/** "2026-11-01" → "Nov 1" */
const dayLabel = (day: string) => new Date(`${day}T12:00:00+05:30`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Kolkata" });
/** Trend dates may be plain days or full timestamps. */
const toDay = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : istDay(value));

export function OverviewTab({ event, gross, netRows }: { event: EventDetailData; gross: number | null; netRows: { createdAt: string; net: number }[] | null }) {
  return (
    <div className="grid grid-cols-1 gap-[25px] lg:grid-cols-[minmax(0,720fr)_minmax(0,495fr)]">
      <SalesCard eventId={event.id} gross={gross} netRows={netRows} />
      <TrafficCard views={event.views} visitors={event.visitors} />
    </div>
  );
}

function SalesCard({ eventId, gross, netRows }: { eventId: string; gross: number | null; netRows: { createdAt: string; net: number }[] | null }) {
  const [range, setRange] = useState("7");
  const trend = useEventSalesTrend(eventId);

  const view = useMemo(() => {
    const days = lastDays(Number(range));
    const inRange = new Set(days);
    const byDay = new Map<string, { tickets: number; gross: number | null; net: number | null }>();
    const add = (a: number | null, b: number | null) => (b === null ? a : (a ?? 0) + b);
    for (const p of trend.data ?? []) {
      const day = toDay(p.date);
      if (!inRange.has(day)) continue;
      const prev = byDay.get(day) ?? { tickets: 0, gross: null, net: null };
      byDay.set(day, { tickets: prev.tickets + p.tickets, gross: add(prev.gross, p.gross), net: add(prev.net, p.net) });
    }
    const points = days.map((day) => ({ day, label: dayLabel(day), tickets: byDay.get(day)?.tickets ?? 0 }));
    const values = [...byDay.values()];
    const hasGross = (trend.data ?? []).some((p) => p.gross !== null);
    const hasNet = (trend.data ?? []).some((p) => p.net !== null);
    return {
      points,
      tickets: values.reduce((s, v) => s + v.tickets, 0),
      // Revenue per day only when the trend reports it; with no sales in range that's an honest ₹0.
      gross: hasGross ? values.reduce((s, v) => s + (v.gross ?? 0), 0) : trend.data && !trend.data.length && gross === 0 ? 0 : null,
      // Net per day from the trend; failing that, the paid orders' breakdowns.
      net: hasNet ? values.reduce((s, v) => s + (v.net ?? 0), 0) : netRows ? netRows.filter((r) => inRange.has(istDay(r.createdAt))).reduce((s, r) => s + r.net, 0) : null,
    };
  }, [trend.data, range, netRows, gross]);

  return (
    <Card className="p-4 sm:p-6">
      <CardHeader
        title="Sales Analytics"
        subtitle="Daily sales for this event"
        action={<Select aria-label="Date range" options={RANGES} value={range} onChange={(e) => setRange(e.target.value)} className="w-[140px]" triggerClassName="h-9 rounded-lg" />}
      />
      <div className="mt-4 grid grid-cols-3 gap-3">
        <MetricTile label="Gross Revenue" value={trend.isPending ? <Skeleton className="mt-1 h-5 w-12" /> : formatINR(view.gross, { whole: true })} />
        <MetricTile label="Net Revenue" value={trend.isPending ? <Skeleton className="mt-1 h-5 w-12" /> : formatINR(view.net, { whole: true })} />
        <MetricTile label="Tickets Sold" value={trend.isPending ? <Skeleton className="mt-1 h-5 w-12" /> : formatCount(view.tickets)} />
      </div>
      <div className="mt-4 h-[250px]">
        {trend.isPending ? (
          <Skeleton className="size-full rounded-xl" />
        ) : trend.isError ? (
          <ErrorState error={trend.error} onRetry={() => trend.refetch()} />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={view.points} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
              <defs>
                <linearGradient id="ev-sales-stroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#421824" />
                  <stop offset="100%" stopColor="#C73F50" />
                </linearGradient>
                <linearGradient id="ev-sales-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C73F50" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#C73F50" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--color-hex-eeeeee)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-hint)" }} interval="preserveStartEnd" minTickGap={16} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-hint)" }} width={36} />
              <Tooltip
                cursor={{ stroke: "var(--color-line)" }}
                contentStyle={{ borderRadius: 10, border: "1px solid var(--color-line)", background: "var(--color-surface)", fontSize: 12 }}
                formatter={(v) => [formatCount(Number(v)), "Tickets sold"]}
              />
              <Area
                type="linear"
                dataKey="tickets"
                stroke="url(#ev-sales-stroke)"
                strokeWidth={2}
                fill="url(#ev-sales-fill)"
                dot={{ r: 4, fill: "var(--color-surface)", stroke: "#C73F50", strokeWidth: 1.5 }}
                activeDot={{ r: 5, fill: "var(--color-surface)", stroke: "#C73F50", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

function TrafficCard({ views, visitors }: { views: number | null; visitors: number | null }) {
  const data = [
    { name: "Total Views", value: views ?? 0, fill: "url(#ev-traffic)" },
    { name: "Unique user", value: visitors ?? 0, fill: "var(--color-blush-strong)" },
  ];
  const empty = !data.some((d) => d.value > 0);
  return (
    <Card className="p-4 sm:p-6">
      <CardHeader title="Event Traffic" subtitle="Visitors to the event page" />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <MetricTile label="Page Views" value={formatCount(views)} />
        <MetricTile label="Unique Visitors" value={formatCount(visitors)} />
      </div>
      <div className="mt-4 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-7">
        <div className="relative size-[190px] shrink-0">
          {empty ? (
            <span className="absolute inset-[5px] rounded-full border-[30px] border-blush-strong" aria-hidden="true" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <defs>
                  <linearGradient id="ev-traffic" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0%" stopColor="#421824" />
                    <stop offset="100%" stopColor="#C73F50" />
                  </linearGradient>
                </defs>
                <Pie data={data} dataKey="value" innerRadius={60} outerRadius={90} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}>
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <ul className="space-y-2.5 text-[13px] font-medium text-ink">
          <li className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-[linear-gradient(135deg,#421824,var(--color-brand-accent))]" aria-hidden="true" />
            Total Views · {formatCount(views)}
          </li>
          <li className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full bg-blush-strong" aria-hidden="true" />
            Unique user · {formatCount(visitors)}
          </li>
        </ul>
      </div>
    </Card>
  );
}

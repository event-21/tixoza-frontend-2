"use client";

import React, { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AVG_TICKET_VALUE, type BookingPoint, type BookingRange } from "@/data/organizerDashboard";

const LINE = "#c73f50";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const parse = (date: string) => new Date(date.length === 7 ? `${date}-01T00:00:00Z` : `${date}T00:00:00Z`);
const dayMonth = (date: string) =>
  parse(date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const month = (date: string) => parse(date).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
/** "Sat, 24 Oct" */
const weekdayDayMonth = (date: string) =>
  `${parse(date).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })}, ${dayMonth(date)}`;

const crore = (rupees: number) => `₹${(rupees / 1e7).toFixed(2)} Cr`;

/** Every `step`-th point, always the last point and the peak; step ticks too close to either are dropped. */
function tickDates(points: BookingPoint[], peak: number, step: number) {
  const last = points.length - 1;
  const gap = Math.max(2, step / 2.5);
  const idx = new Set([peak, last]);
  for (let i = 0; i < last; i += step) if (Math.abs(i - peak) >= gap && last - i >= gap) idx.add(i);
  return [...idx].sort((a, b) => a - b).map((i) => points[i]!.date);
}

interface Props {
  points: BookingPoint[];
  range: BookingRange;
}

export function BookingActivityChart({ points, range }: Props) {
  const monthly = range === "1Y";
  const peak = useMemo(() => points.reduce((best, p, i) => (p.bookings > points[best]!.bookings ? i : best), 0), [points]);
  const peakDate = points[peak]!.date;
  const step = range === "7D" ? 1 : range === "30D" ? 7 : range === "90D" ? 14 : 2;
  const ticks = useMemo(() => tickDates(points, peak, step), [points, peak, step]);
  const max = Math.max(...points.map((p) => p.bookings));
  const yTop = Math.ceil(max / 5000) * 5000;
  const yTicks = Array.from({ length: yTop / 5000 }, (_, i) => (i + 1) * 5000);

  // Markers on the labelled weeks only, so the line stays clean (never a dot on every point).
  const markerDates = new Set(ticks);

  return (
    <div className="h-[230px] w-full sm:h-[228px]" role="img" aria-label={`Bookings per ${monthly ? "month" : "day"}, peak ${max.toLocaleString("en-US")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="booking-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={LINE} stopOpacity={0.14} />
              <stop offset="100%" stopColor={LINE} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e4e4e7" strokeDasharray="3 4" />
          <XAxis
            dataKey="date"
            ticks={ticks}
            interval={0}
            tickLine={false}
            axisLine={{ stroke: "#e4e4e7" }}
            tickMargin={12}
            tick={({ x, y, payload }) => {
              const isPeak = payload.value === peakDate;
              const label = monthly ? month(payload.value) : dayMonth(payload.value);
              // Edge labels hang inward so they aren't clipped by the plot area.
              const anchor = payload.value === points[0]!.date ? "start" : payload.value === points.at(-1)!.date ? "end" : "middle";
              return (
                <text x={x} y={y} dy={4} textAnchor={anchor} fontFamily={MONO} fontSize={11} fill={isPeak ? LINE : "#71717a"} fontWeight={isPeak ? 600 : 400}>
                  {isPeak ? `${label} (Peak)` : label}
                </text>
              );
            }}
          />
          <YAxis
            ticks={yTicks}
            domain={[5000, yTop]}
            allowDataOverflow
            tickLine={false}
            axisLine={false}
            width={52}
            tick={{ fontFamily: MONO, fontSize: 11, fill: "#a1a1aa" }}
            tickFormatter={(v: number) => `${v / 1000}k`}
          />
          <Tooltip
            defaultIndex={peak}
            cursor={{ stroke: "#d4d4d8", strokeDasharray: "3 3" }}
            offset={14}
            wrapperStyle={{ outline: "none" }}
            content={({ active, payload }) => {
              const p = active && (payload?.[0]?.payload as BookingPoint | undefined);
              if (!p) return null;
              const head = monthly ? parse(p.date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : weekdayDayMonth(p.date);
              return (
                <div className="min-w-[200px] rounded bg-black px-3 py-2.5 text-white shadow-lg">
                  <div className="text-[10px] uppercase tracking-[0.06em] text-zinc-300">
                    {head}
                    {p.note && ` (${p.note})`}
                  </div>
                  <div className="mt-1 flex items-end justify-between gap-6">
                    <div className="text-sm font-semibold leading-5">
                      {p.bookings.toLocaleString("en-US")}
                      <div>{monthly ? "avg / day" : "bookings"}</div>
                    </div>
                    {!monthly && (
                      <div className="pb-0.5 text-[11px] leading-4 text-[#ff8f9c]">
                        • {crore(p.bookings * AVG_TICKET_VALUE)} day
                        <br />
                        GMV
                      </div>
                    )}
                  </div>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="bookings"
            stroke={LINE}
            strokeWidth={2}
            fill="url(#booking-fill)"
            isAnimationActive={false}
            dot={({ cx, cy, payload, index }) =>
              markerDates.has((payload as BookingPoint).date) && index !== 0 ? (
                <circle key={index} cx={cx} cy={cy} r={4} fill={LINE} stroke="#fff" strokeWidth={2} />
              ) : (
                <g key={index} />
              )
            }
            activeDot={{ r: 5, fill: LINE, stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

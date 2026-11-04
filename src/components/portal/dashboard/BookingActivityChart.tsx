"use client";

import React, { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AVG_TICKET_VALUE, type BookingPoint, type BookingRange } from "@/data/organizerDashboard";

const LINE = "#c73f50";
const MONO = "'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const Y_AXIS_WIDTH = 40;
const TIP_WIDTH = 231;
/** The pinned peak card sits left of the peak so it covers the crest, as in the design. */
const TIP_PEAK_OFFSET = 176;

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
  const lastGap = Math.max(2, step / 2.5);
  const idx = new Set([peak, last]);
  for (let i = 0; i < last; i += step) if (Math.abs(i - peak) >= 2 && last - i >= lastGap) idx.add(i);
  return [...idx].sort((a, b) => a - b).map((i) => points[i]!.date);
}

function TipCard({ point, monthly }: { point: BookingPoint; monthly: boolean }) {
  const head = monthly
    ? parse(point.date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    : weekdayDayMonth(point.date);
  return (
    <div className="rounded-sm border border-zinc-800 bg-black px-3 pb-[7px] pt-[7px] text-white shadow-lg" style={{ width: TIP_WIDTH }}>
      <div className="text-[10px] uppercase leading-3 tracking-[0.05em] text-zinc-300">
        {head}
        {point.note && ` (${point.note})`}
      </div>
      <div className="mt-0.5 flex items-start justify-between gap-4">
        <div className="text-sm font-semibold leading-[21px]">
          {point.bookings.toLocaleString("en-US")}
          <div>{monthly ? "avg / day" : "bookings"}</div>
        </div>
        {!monthly && (
          <div className="w-[95px] pt-[3px] text-[11px] leading-[17px] text-[#fda4af]">
            • {crore(point.bookings * AVG_TICKET_VALUE)} day
            <br />
            GMV
          </div>
        )}
      </div>
    </div>
  );
}

interface Props {
  points: BookingPoint[];
  range: BookingRange;
}

export function BookingActivityChart({ points, range }: Props) {
  const monthly = range === "1Y";
  const [hovering, setHovering] = useState(false);
  const peak = useMemo(() => points.reduce((best, p, i) => (p.bookings > points[best]!.bookings ? i : best), 0), [points]);
  const peakDate = points[peak]!.date;
  const step = range === "7D" ? 1 : range === "30D" ? 7 : range === "90D" ? 14 : 2;
  const ticks = useMemo(() => tickDates(points, peak, step), [points, peak, step]);
  const max = Math.max(...points.map((p) => p.bookings));
  const yTop = Math.ceil(max / 5000) * 5000;
  const yTicks = Array.from({ length: yTop / 5000 }, (_, i) => (i + 1) * 5000);

  // A few dots only, so the line stays clean (never one on every point).
  const hasMarker = (p: BookingPoint) => (range === "30D" ? !!p.marker : ticks.includes(p.date));
  const peakAt = peak / (points.length - 1);

  return (
    <div className="relative" role="img" aria-label={`Bookings per ${monthly ? "month" : "day"}, peak ${max.toLocaleString("en-US")}`}>
      <div className="h-[214px] w-full [&_svg]:overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={points}
            margin={{ top: 25, right: 0, bottom: 0, left: 0 }}
            onMouseMove={() => setHovering(true)}
            onMouseLeave={() => setHovering(false)}
          >
            <defs>
              <linearGradient id="booking-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={LINE} stopOpacity={0.22} />
                <stop offset="100%" stopColor={LINE} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#efeff1" strokeDasharray="2 4" />
            <XAxis dataKey="date" tick={false} tickLine={false} height={2} axisLine={{ stroke: "#eeeef0", strokeWidth: 2 }} />
            <YAxis
              ticks={yTicks}
              domain={[5000, yTop]}
              tickLine={false}
              axisLine={false}
              width={Y_AXIS_WIDTH}
              interval={0}
              tickMargin={2}
              tick={{ fontFamily: MONO, fontSize: 11, fill: "#a1a1aa" }}
              tickFormatter={(v: number) => `${v / 1000}k`}
            />
            <Tooltip
              cursor={{ stroke: "#d4d4d8", strokeDasharray: "3 3" }}
              offset={14}
              wrapperStyle={{ outline: "none" }}
              content={({ active, payload }) => {
                const p = active && (payload?.[0]?.payload as BookingPoint | undefined);
                return p ? <TipCard point={p} monthly={monthly} /> : null;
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
                hasMarker(payload as BookingPoint) && index !== 0 ? (
                  <circle key={index} cx={cx} cy={cy} r={3.5} fill={LINE} />
                ) : (
                  <g key={index} />
                )
              }
              activeDot={{ r: 5, fill: LINE, stroke: "#fff", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {!hovering && (
        <div
          className="pointer-events-none absolute top-2"
          style={{
            left: `clamp(0px, calc(${Y_AXIS_WIDTH}px + (100% - ${Y_AXIS_WIDTH}px) * ${peakAt} - ${TIP_PEAK_OFFSET}px), calc(100% - ${TIP_WIDTH}px))`,
          }}
        >
          <TipCard point={points[peak]!} monthly={monthly} />
        </div>
      )}

      <div
        className="mt-4 flex justify-between whitespace-nowrap font-['Roboto_Mono',monospace] text-[10px] leading-4 text-zinc-500 sm:text-[11px]"
        style={{ paddingLeft: Y_AXIS_WIDTH }}
      >
        {ticks.map((date, i) => {
          const isPeak = date === peakDate;
          // Too many labels for a phone: keep the ends, the peak and every other tick.
          const phoneHidden = !isPeak && i % 2 === 1 && i !== ticks.length - 1;
          const label = monthly ? month(date) : dayMonth(date);
          return (
            <span key={date} className={isPeak ? "font-semibold text-brand-accent" : phoneHidden ? "max-sm:hidden" : undefined}>
              {isPeak ? `${label} (Peak)` : label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

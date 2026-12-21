"use client";

import React, { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartPoint } from "@/lib/portal/moneyAdapters";

const LINE = "#c73f50";
const MONO = "'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const Y_AXIS_WIDTH = 40;
const TIP_WIDTH = 170;
/** The pinned peak card sits left of the peak so it covers the crest, as in the design. */
const TIP_PEAK_OFFSET = 120;

const parse = (date: string) => new Date(date.length === 7 ? `${date}-01T00:00:00Z` : `${date}T00:00:00Z`);
const dayMonth = (date: string) => parse(date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
const month = (date: string) => parse(date).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
const pointLabel = (p: ChartPoint, monthly: boolean) => p.label ?? (monthly ? month(p.date) : dayMonth(p.date));

function niceStep(max: number) {
  const rough = Math.max(max, 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].find((s) => s * magnitude >= rough)! * magnitude;
  return Math.max(step, 1);
}

/** Every `step`-th point, always the last point and the peak; step ticks too close to either are dropped. */
function tickIndexes(count: number, peak: number, step: number) {
  const last = count - 1;
  const lastGap = Math.max(2, step / 2.5);
  const idx = new Set([peak, last]);
  for (let i = 0; i < last; i += step) if (Math.abs(i - peak) >= 2 && last - i >= lastGap) idx.add(i);
  return [...idx].sort((a, b) => a - b);
}

function TipCard({ point, monthly, unit }: { point: ChartPoint; monthly: boolean; unit: string }) {
  const head = point.label ?? (monthly ? parse(point.date).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : parse(point.date).toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" }));
  return (
    <div className="rounded-sm border border-zinc-800 bg-black px-3 py-[7px] text-white shadow-lg" style={{ width: TIP_WIDTH }}>
      <div className="text-[10px] uppercase leading-3 tracking-[0.05em] text-zinc-300 dark:text-[#d4d4d8]">{head}</div>
      <div className="mt-0.5 text-sm font-semibold leading-[21px]">
        {point.bookings.toLocaleString("en-US")} {unit}
      </div>
    </div>
  );
}

interface Props {
  points: ChartPoint[];
  monthly: boolean;
  unit: string;
}

export function BookingActivityChart({ points, monthly, unit }: Props) {
  const [hovering, setHovering] = useState(false);
  const peak = useMemo(() => points.reduce((best, p, i) => (p.bookings > points[best]!.bookings ? i : best), 0), [points]);
  const max = points[peak]!.bookings;
  const step = Math.max(1, Math.round(points.length / 5));
  const ticks = useMemo(() => tickIndexes(points.length, peak, step), [points.length, peak, step]);
  const yStep = niceStep(max);
  const yTop = Math.ceil(Math.max(max, 1) / yStep) * yStep;
  const yTicks = Array.from({ length: Math.round(yTop / yStep) + 1 }, (_, i) => i * yStep);
  const peakAt = points.length > 1 ? peak / (points.length - 1) : 0;

  return (
    <div className="relative" role="img" aria-label={`${unit} per ${monthly ? "month" : "day"}, peak ${max.toLocaleString("en-US")}`}>
      <div className="h-[214px] w-full [&_svg]:overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 25, right: 0, bottom: 0, left: 0 }} onMouseMove={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
            <defs>
              <linearGradient id="booking-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={LINE} stopOpacity={0.22} />
                <stop offset="100%" stopColor={LINE} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-hex-f1f1f3)" strokeDasharray="2 4" />
            <XAxis dataKey="date" tick={false} tickLine={false} height={2} axisLine={{ stroke: "var(--color-hex-eeeef0)", strokeWidth: 2 }} />
            <YAxis
              ticks={yTicks}
              domain={[0, yTop]}
              tickLine={false}
              axisLine={false}
              width={Y_AXIS_WIDTH}
              interval={0}
              tickMargin={2}
              tick={{ fontFamily: MONO, fontSize: 11, fill: "var(--color-hint)" }}
              tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-hex-d4d4d8)", strokeDasharray: "3 3" }}
              offset={14}
              wrapperStyle={{ outline: "none" }}
              content={({ active, payload }) => {
                const p = active && (payload?.[0]?.payload as ChartPoint | undefined);
                return p ? <TipCard point={p} monthly={monthly} unit={unit} /> : null;
              }}
            />
            <Area type="monotone" dataKey="bookings" stroke={LINE} strokeWidth={2} fill="url(#booking-fill)" isAnimationActive={false} dot={points.length === 1 ? { r: 3.5, fill: LINE } : false} activeDot={{ r: 5, fill: LINE, stroke: "var(--color-surface)", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {!hovering && (
        <div className="pointer-events-none absolute top-2" style={{ left: `clamp(0px, calc(${Y_AXIS_WIDTH}px + (100% - ${Y_AXIS_WIDTH}px) * ${peakAt} - ${TIP_PEAK_OFFSET}px), calc(100% - ${TIP_WIDTH}px))` }}>
          <TipCard point={points[peak]!} monthly={monthly} unit={unit} />
        </div>
      )}

      <div className="mt-4 flex justify-between whitespace-nowrap font-['Roboto_Mono',monospace] text-[10px] leading-4 text-zinc-500 sm:text-[11px]" style={{ paddingLeft: Y_AXIS_WIDTH }}>
        {ticks.map((index, i) => {
          const isPeak = index === peak;
          // Too many labels for a phone: keep the ends, the peak and every other tick.
          const phoneHidden = !isPeak && i % 2 === 1 && i !== ticks.length - 1;
          const label = pointLabel(points[index]!, monthly);
          return (
            <span key={index} className={isPeak ? "font-semibold text-brand-accent" : phoneHidden ? "max-sm:hidden" : undefined}>
              {isPeak ? `${label} (Peak)` : label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

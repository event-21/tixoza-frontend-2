"use client";

import React, { useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr, type RevenuePoint, type RevenueView } from "@/lib/portal/moneyAdapters";

const LINE = "#c73f50";
const Y_AXIS_WIDTH = 72;
const TIP_WIDTH = 170;
/** The pinned card sits left of the peak and over the crest, as in the design. */
const TIP_PEAK_OFFSET = 120;

const compact = (value: number) => {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e7) return `${sign}₹${+(abs / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${sign}₹${+(abs / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `${sign}₹${+(abs / 1e3).toFixed(1)}k`;
  return `${sign}₹${+abs.toFixed(0)}`;
};

function TipCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-md bg-black px-3.5 py-2 text-white shadow-lg" style={{ width: TIP_WIDTH }}>
      <div className="text-[11px] leading-4 text-zinc-200 dark:text-[#e4e4e7]">{title}</div>
      <div className="text-sm font-semibold leading-[18px]">{value}</div>
    </div>
  );
}

export function RevenueChart({ points, view }: { points: RevenuePoint[]; view: RevenueView }) {
  const [hovering, setHovering] = useState(false);
  const peak = points.reduce((best, p, i) => (p.net > points[best]!.net ? i : best), 0);
  const peakAt = points.length > 1 ? peak / (points.length - 1) : 0;
  const every = Math.max(1, Math.round(points.length / 6));
  const labels = points.filter((_, i) => i === points.length - 1 || (i % every === 0 && points.length - 1 - i >= every / 2));

  return (
    <div className="relative" role="img" aria-label={`${view} ledger movement, peak ${inr(points[peak]!.net)}`}>
      <div className="h-[253px] w-full [&_svg]:overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} onMouseMove={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
            <defs>
              <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6B0F2A" stopOpacity={0.16} />
                <stop offset="100%" stopColor="#6B0F2A" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey="label" tick={false} tickLine={false} axisLine={{ stroke: "var(--color-line)" }} height={2} />
            <YAxis tickLine={false} axisLine={false} width={Y_AXIS_WIDTH} tick={{ fontSize: 13, fill: "var(--color-body)" }} tickFormatter={compact} />
            <Tooltip
              cursor={{ stroke: LINE, strokeDasharray: "2 3", strokeOpacity: 0.7 }}
              offset={14}
              wrapperStyle={{ outline: "none" }}
              content={({ active, payload }) => {
                const p = active && (payload?.[0]?.payload as RevenuePoint | undefined);
                return p ? <TipCard title={p.label} value={inr(p.net)} /> : null;
              }}
            />
            <Area type="monotone" dataKey="net" stroke={LINE} strokeWidth={2.5} fill="url(#revenue-fill)" isAnimationActive={false} dot={false} activeDot={{ r: 5, fill: LINE, stroke: "var(--color-surface)", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {!hovering && points[peak]!.net > 0 && (
        <div className="pointer-events-none absolute top-3.5" style={{ left: `clamp(0px, calc(${Y_AXIS_WIDTH}px + (100% - ${Y_AXIS_WIDTH}px) * ${peakAt} - ${TIP_PEAK_OFFSET}px), calc(100% - ${TIP_WIDTH}px))` }}>
          <TipCard title={`Peak: ${points[peak]!.label}`} value={inr(points[peak]!.net)} />
        </div>
      )}

      <div className="mt-1.5 flex justify-between whitespace-nowrap text-xs leading-6 text-body sm:text-sm" style={{ paddingLeft: Y_AXIS_WIDTH }}>
        {labels.map((p, i) => (
          <span key={p.label} className={i % 2 ? "max-sm:hidden" : undefined}>
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

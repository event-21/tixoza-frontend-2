"use client";

import React, { useState } from "react";
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PEAK_INDEX, REVENUE_PEAK, type RevenuePoint, type RevenueView } from "@/data/organizerFinance";

const LINE = "#c73f50";
const Y_AXIS_WIDTH = 66;
const TIP_WIDTH = 201;
/** The pinned card sits left of the peak and over the crest, as in the design. */
const TIP_PEAK_OFFSET = 136;
const TICK_EVERY = { Daily: 4, Weekly: 1, Cumulative: 4 } as const;

const lakh = (value: number) => (value === 0 ? "₹0" : `₹${value.toLocaleString("en-IN")}L`);

function TipCard({ title, value, change }: { title: string; value: string; change: string }) {
  return (
    <div className="rounded-md bg-black px-3.5 py-2 text-white shadow-lg" style={{ width: TIP_WIDTH }}>
      <div className="text-[11px] leading-4 text-zinc-200">{title}</div>
      <div className="text-sm font-semibold leading-[18px]">{value}</div>
      <div className="pl-[63px] text-xs font-semibold leading-4 text-[#FDA4AF]">{change}</div>
    </div>
  );
}

export function RevenueChart({ points, view }: { points: RevenuePoint[]; view: RevenueView }) {
  const [hovering, setHovering] = useState(false);
  const peakAt = PEAK_INDEX / (points.length - 1);
  const max = Math.max(...points.map((p) => p.net));
  const top = Math.ceil(max / 10) * 10 < 50 ? 50 : Math.ceil(max / 50) * 50;
  const yTicks = Array.from({ length: 6 }, (_, i) => (top / 5) * i);
  const every = TICK_EVERY[view];
  const labels = points.filter((_, i) => i === 0 || i === points.length - 1 || ((i + 1) % 5 === 0 && every === 4 && points.length - 1 - i >= 3) || every === 1);

  return (
    <div className="relative" role="img" aria-label={`${view} net revenue against the prior period`}>
      <div className="h-[253px] w-full [&_svg]:overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} onMouseMove={() => setHovering(true)} onMouseLeave={() => setHovering(false)}>
            <defs>
              <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6B0F2A" stopOpacity={0.16} />
                <stop offset="100%" stopColor="#6B0F2A" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#FBE9EC" />
            <XAxis dataKey="label" tick={false} tickLine={false} axisLine={{ stroke: "#FBE9EC" }} height={2} />
            <YAxis ticks={yTicks} domain={[0, top]} tickLine={false} axisLine={false} width={Y_AXIS_WIDTH} interval={0} tick={{ fontSize: 16, fill: "#6C6C6C" }} tickFormatter={lakh} />
            <Tooltip
              cursor={{ stroke: LINE, strokeDasharray: "2 3", strokeOpacity: 0.7 }}
              offset={14}
              wrapperStyle={{ outline: "none" }}
              content={({ active, payload }) => {
                const p = active && (payload?.[0]?.payload as RevenuePoint | undefined);
                if (!p) return null;
                const change = ((p.net - p.prior) / p.prior) * 100;
                return <TipCard title={p.label} value={lakh(p.net)} change={`${change >= 0 ? "+" : ""}${change.toFixed(1)}%`} />;
              }}
            />
            <Area
              type="monotone"
              dataKey="net"
              stroke={LINE}
              strokeWidth={2.5}
              fill="url(#revenue-fill)"
              isAnimationActive={false}
              dot={({ cx, cy, payload, index }) => ((payload as RevenuePoint).marker ? <circle key={index} cx={cx} cy={cy} r={4} fill={LINE} /> : <g key={index} />)}
              activeDot={{ r: 5, fill: LINE, stroke: "#fff", strokeWidth: 2 }}
            />
            <Line type="monotone" dataKey="prior" stroke="#F7C6CE" strokeWidth={1.5} strokeDasharray="5 4" dot={false} activeDot={false} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {view === "Daily" && !hovering && (
        <>
          <div
            className="pointer-events-none absolute top-3.5"
            style={{ left: `clamp(0px, calc(${Y_AXIS_WIDTH}px + (100% - ${Y_AXIS_WIDTH}px) * ${peakAt} - ${TIP_PEAK_OFFSET}px), calc(100% - ${TIP_WIDTH}px))` }}
          >
            <TipCard title={REVENUE_PEAK.label} value={REVENUE_PEAK.value} change={REVENUE_PEAK.change} />
          </div>
          <span
            className="pointer-events-none absolute top-[70px] h-[181px] border-l border-dashed border-[#C73F50]/70"
            style={{ left: `calc(${Y_AXIS_WIDTH}px + (100% - ${Y_AXIS_WIDTH}px) * ${peakAt})` }}
            aria-hidden
          />
        </>
      )}

      <div className="mt-1.5 flex justify-between whitespace-nowrap text-sm leading-6 text-[#6C6C6C] sm:text-base" style={{ paddingLeft: Y_AXIS_WIDTH }}>
        {labels.map((p, i) => (
          <span key={p.label} className={i % 3 ? "max-sm:hidden" : undefined}>
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

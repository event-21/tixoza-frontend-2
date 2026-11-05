"use client";

import React from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataState } from "@/components/portal/ui/DataState";
import { Panel } from "@/components/portal/ui/DetailKit";
import { count, formatDate, rupees, toSalesTrend, type TrendPoint } from "@/lib/portal/eventsAdapters";
import { useSalesTrend } from "@/lib/portal/eventsQueries";

const LINE = "#c73f50";
const MONO = "'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
/** "01 Oct" for ISO days; any other label the API sends is shown as it came. */
const dayLabel = (date: string) => (/^\d{4}-\d{2}-\d{2}/.test(date) ? formatDate(date).slice(0, 6) : date);

function Tip({ point }: { point: TrendPoint }) {
  return (
    <div className="rounded-sm border border-zinc-800 bg-black px-3 py-[7px] text-white shadow-lg">
      <div className="text-[10px] uppercase leading-3 tracking-[0.05em] text-zinc-300">{point.date}</div>
      <div className="mt-0.5 text-sm font-semibold leading-[21px]">{count(point.tickets)} tickets</div>
      {point.revenue !== null && <div className="text-[11px] leading-[17px] text-[#fda4af]">{rupees(point.revenue)}</div>}
    </div>
  );
}

export function AnalyticsTab({ eventId }: { eventId: string }) {
  const trend = useSalesTrend(eventId);
  const points = toSalesTrend(trend.data);
  const total = points.reduce((sum, p) => sum + p.tickets, 0);

  return (
    <Panel title="Sales Trend">
      <DataState query={trend} empty={!points.length} emptyLabel="No sales data to chart yet">
        <div className="p-5">
          <div className="h-[260px] w-full" role="img" aria-label={`Tickets sold over time, ${count(total)} in total`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 12, right: 24, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="event-sales-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={LINE} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={LINE} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#efeff1" strokeDasharray="2 4" />
                <XAxis dataKey="date" tickFormatter={dayLabel} tickLine={false} axisLine={{ stroke: "#eeeef0", strokeWidth: 2 }} minTickGap={32} tick={{ fontFamily: MONO, fontSize: 11, fill: "#a1a1aa" }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} tick={{ fontFamily: MONO, fontSize: 11, fill: "#a1a1aa" }} />
                <Tooltip
                  cursor={{ stroke: "#d4d4d8", strokeDasharray: "3 3" }}
                  wrapperStyle={{ outline: "none" }}
                  content={({ active, payload }) => {
                    const point = active && (payload?.[0]?.payload as TrendPoint | undefined);
                    return point ? <Tip point={point} /> : null;
                  }}
                />
                <Area type="monotone" dataKey="tickets" stroke={LINE} strokeWidth={2} fill="url(#event-sales-fill)" isAnimationActive={false} activeDot={{ r: 5, fill: LINE, stroke: "#fff", strokeWidth: 2 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </DataState>
    </Panel>
  );
}

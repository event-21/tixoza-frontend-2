"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { getModuleConfig } from "../../../core/module-registry";
import { apiClient } from "../../../services/api-client";
import { DynamicIcon, IconType } from "../../../design-system/icons";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  CartesianGrid,
} from "recharts";

interface WidgetConfig {
  type: "stat" | "chart" | "activity";
  source?: string;
  aggregation?: "count";
  label: string;
  gridSpan?: 1 | 2 | 3 | 4;
  icon?: IconType;
  chartType?: "line" | "bar";
}

interface StatData {
  value: number;
  change: string;
  trend: "up" | "down" | "neutral";
}

const mockLineData = [
  { name: "Jan", volume: 30, patients: 45 },
  { name: "Feb", volume: 45, patients: 52 },
  { name: "Mar", volume: 38, patients: 49 },
  { name: "Apr", volume: 75, patients: 68 },
  { name: "May", volume: 60, patients: 74 },
  { name: "Jun", volume: 90, patients: 88 },
  { name: "Jul", volume: 82, patients: 95 },
];

export const DashboardBuilder: React.FC = () => {
  const [stats, setStats] = useState<Record<string, StatData>>({});
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const widgets: WidgetConfig[] = [
    { type: "stat", source: "users", aggregation: "count", label: "Active Platform Users", gridSpan: 1, icon: "Users" },
    { type: "stat", source: "doctors", aggregation: "count", label: "Registered Doctors", gridSpan: 1, icon: "HeartPulse" },
    { type: "stat", source: "blogs", aggregation: "count", label: "CMS Blog Articles", gridSpan: 1, icon: "BookOpen" },
    { type: "stat", source: "roles", aggregation: "count", label: "Security Role Groups", gridSpan: 1, icon: "Shield" },
    { type: "chart", label: "Patient Growth & Appointment Volume", gridSpan: 2, chartType: "line" },
    { type: "chart", label: "Module Telemetry Volume", gridSpan: 2, chartType: "bar" },
    { type: "activity", label: "Recent System Activities", gridSpan: 4 },
  ];

  // Map database stats into Recharts format dynamically
  const barData = [
    { name: "Users", count: stats.users?.value || 0 },
    { name: "Doctors", count: stats.doctors?.value || 0 },
    { name: "Blogs", count: stats.blogs?.value || 0 },
    { name: "Roles", count: stats.roles?.value || 0 },
  ];

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const counts: Record<string, StatData> = {};
        const sources = ["users", "doctors", "blogs", "roles"];
        
        for (const src of sources) {
          const config = getModuleConfig(src);
          if (config) {
            try {
              const res: any = await apiClient.get(`/admin/${src}?limit=1`);
              const total = res.totalCount ?? 0;
              counts[src] = {
                value: total,
                change: total > 2 ? "+8.3%" : "0%",
                trend: total > 2 ? "up" : "neutral",
              };
            } catch {
              counts[src] = { value: 0, change: "0%", trend: "neutral" };
            }
          }
        }
        setStats(counts);

        try {
          const actRes: any = await apiClient.get("/admin/audit-logs?limit=5");
          setActivities(actRes.data || []);
        } catch {
          setActivities([]);
        }
      } catch (err) {
        console.error("Dashboard builder data loader error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="h-28" />
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {widgets.map((widget, idx) => {
        const spanClass = {
          1: "col-span-1",
          2: "col-span-1 lg:col-span-2",
          3: "col-span-1 lg:col-span-3",
          4: "col-span-1 lg:col-span-4",
        }[widget.gridSpan || 1];

        // 1. Render Stat Cards
        if (widget.type === "stat" && widget.source) {
          const data = stats[widget.source] || { value: 0, change: "0%", trend: "neutral" };
          return (
            <Card key={idx} className={spanClass}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                  {widget.label}
                </CardTitle>
                {widget.icon && <DynamicIcon name={widget.icon} className="text-neutral-400" size={16} />}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-neutral-900">{data.value}</div>
                <div className="flex items-center space-x-1.5 mt-1">
                  <Badge
                    variant={
                      data.trend === "up"
                        ? "success"
                        : data.trend === "down"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {data.change}
                  </Badge>
                  <span className="text-xxs text-neutral-400">vs last month</span>
                </div>
              </CardContent>
            </Card>
          );
        }

        // 2. Render Recharts Visualization Cards
        if (widget.type === "chart") {
          return (
            <Card key={idx} className={spanClass}>
              <CardHeader>
                <CardTitle className="text-sm font-semibold text-neutral-700">{widget.label}</CardTitle>
              </CardHeader>
              <CardContent className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {widget.chartType === "line" ? (
                    <AreaChart data={mockLineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-brand-500)" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="var(--color-brand-500)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} />
                      <ChartTooltip />
                      <Area
                        type="monotone"
                        dataKey="volume"
                        stroke="var(--color-brand-500)"
                        fillOpacity={1}
                        fill="url(#colorVolume)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis fontSize={10} tickLine={false} axisLine={false} />
                      <ChartTooltip />
                      <Bar dataKey="count" fill="var(--color-brand-400)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </CardContent>
            </Card>
          );
        }

        // 3. Render Activity Feed Card
        if (widget.type === "activity") {
          return (
            <Card key={idx} className={spanClass}>
              <CardHeader>
                <CardTitle className="text-sm font-semibold text-neutral-700">{widget.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activities.length === 0 ? (
                    <div className="text-center text-xs text-neutral-400 py-6">
                      No system activities logged yet.
                    </div>
                  ) : (
                    activities.map((act) => (
                      <div
                        key={act.id}
                        className="flex items-start space-x-3 text-xs border-b border-neutral-50 pb-3 last:border-0 last:pb-0"
                      >
                        <div className="mt-0.5 rounded-full p-1 bg-neutral-100 text-neutral-600">
                          <DynamicIcon name="Activity" size={14} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-neutral-800">
                              {act.action.toUpperCase()}
                            </span>
                            <span className="text-neutral-400 text-xxs">
                              {new Date(act.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-neutral-500 mt-0.5">
                            Modified <span className="font-semibold">{act.module}</span> record.
                          </p>
                          {act.ip && (
                            <span className="text-xxs text-neutral-400 block mt-1">
                              IP: {act.ip} • Browser: {act.browser?.substring(0, 35)}...
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          );
        }

        return null;
      })}
    </div>
  );
};
export default DashboardBuilder;

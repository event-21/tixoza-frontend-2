"use client";

import React, { useEffect, useState } from "react";
import { Activity, Clock, ShieldAlert, Monitor, Globe } from "lucide-react";
import { Badge } from "../../ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/card";
import { apiClient } from "../../../services/api-client";

interface LogItem {
  id: string;
  action: string;
  module: string;
  createdAt: string;
  ip?: string;
  browser?: string;
  oldData?: string;
  newData?: string;
}

export const ActivityTimeline: React.FC = () => {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimeline = async () => {
      try {
        setLoading(true);
        const res: any = await apiClient.get("/admin/audit-logs?limit=20");
        setLogs(res.data || []);
      } catch (err) {
        console.error("Activity timeline loader error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTimeline();
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 w-full bg-neutral-50 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center text-sm text-neutral-400 py-10">
        No database audit activity telemetry logged yet.
      </div>
    );
  }

  return (
    <div className="relative border-l border-neutral-200 pl-6 space-y-6 ml-4">
      {logs.map((log) => {
        let badgeVariant: "success" | "warning" | "destructive" | "secondary" = "secondary";
        if (log.action === "create" || log.action === "login") badgeVariant = "success";
        if (log.action === "update" || log.action === "permission_change") badgeVariant = "warning";
        if (log.action === "delete" || log.action === "logout") badgeVariant = "destructive";

        return (
          <div key={log.id} className="relative group">
            {/* Timeline Circle Bullet */}
            <div className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full bg-neutral-200 border-2 border-white group-hover:bg-brand-500 transition-colors" />

            <div className="flex flex-col space-y-1 bg-white p-4 rounded-xl border border-neutral-200 shadow-xxs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                <div className="flex items-center space-x-2">
                  <Badge variant={badgeVariant}>
                    {log.action.toUpperCase()}
                  </Badge>
                  <span className="text-sm font-semibold text-neutral-800">
                    Modified {log.module} entity
                  </span>
                </div>
                <div className="flex items-center text-neutral-400 text-xxs space-x-1">
                  <Clock size={10} />
                  <span>{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              </div>

              {/* Action specific details */}
              <p className="text-xs text-neutral-500 mt-1">
                Completed {log.action} action on schema database model <span className="font-semibold">{log.module}</span>.
              </p>

              {/* Render JSON diff details if present */}
              {log.newData && (
                <div className="bg-neutral-50 p-2.5 rounded-md text-[10px] font-mono text-neutral-600 mt-2 overflow-x-auto max-h-24">
                  {log.newData}
                </div>
              )}

              {/* IP / UA Footer Details */}
              {log.ip && (
                <div className="flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-2 mt-2 text-xxs text-neutral-400">
                  <span className="flex items-center space-x-1">
                    <Globe size={10} />
                    <span>IP: {log.ip}</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <Monitor size={10} />
                    <span>UA: {log.browser?.substring(0, 40)}...</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
export default ActivityTimeline;

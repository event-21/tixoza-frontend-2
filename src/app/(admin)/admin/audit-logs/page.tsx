"use client";

import React from "react";
import { ActivityTimeline } from "../../../../components/enterprise/activity/ActivityTimeline";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "../../../../components/ui/card";
import { Shield } from "lucide-react";

export default function AuditLogsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Audit Trails & Activity Logs</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Historical log records of all system configuration changes, authentication sessions, and metadata operations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-neutral-700 flex items-center space-x-2">
            <Shield size={16} />
            <span>Activity Telemetry Timeline</span>
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400 mt-1">
            Browse database events logged by the system rate-limiter, session guard, and repositories.
          </CardDescription>
        </CardHeader>
        <CardContent className="py-6">
          <ActivityTimeline />
        </CardContent>
      </Card>
    </div>
  );
}

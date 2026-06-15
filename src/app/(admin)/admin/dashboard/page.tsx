"use client";

import React from "react";
import { DashboardBuilder } from "../../../../components/enterprise/dashboard/DashboardBuilder";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Administration Console</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Real-time metrics, system telemetry records, and registered module analytics summaries.
        </p>
      </div>
      <DashboardBuilder />
    </div>
  );
}

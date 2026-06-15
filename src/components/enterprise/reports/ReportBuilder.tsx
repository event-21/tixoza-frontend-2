"use client";

import React, { useState, useEffect } from "react";
import { SlidersHorizontal, FileSpreadsheet, Printer, TrendingUp, HelpCircle } from "lucide-react";
import { moduleRegistry, RegistryModule } from "../../../core/module-registry";
import { Button } from "../../ui/button";
import { Select } from "../../ui/select";
import { Badge } from "../../ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "../../ui/card";
import { Checkbox } from "../../ui/checkbox";
import { apiClient } from "../../../services/api-client";

export const ReportBuilder: React.FC = () => {
  const reportableModules = moduleRegistry.filter((m) => m.reports);
  const [selectedModuleKey, setSelectedModuleKey] = useState(reportableModules[0]?.key || "");
  
  // Selection/Aggregation Configuration
  const [columns, setColumns] = useState<string[]>([]);
  const [groupBy, setGroupBy] = useState<string>("");
  const [aggregateOp, setAggregateOp] = useState<"count" | "avg" | "sum">("count");
  const [aggregateField, setAggregateField] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");

  // Report results state
  const [reportData, setReportData] = useState<any[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);

  const activeModule = moduleRegistry.find((m) => m.key === selectedModuleKey);

  // Reset columns/fields when active module changes
  useEffect(() => {
    if (activeModule) {
      setColumns(activeModule.columns.map((c) => c.key));
      setGroupBy("");
      setAggregateField("");
      setAggregateOp("count");
      setReportData([]);
    }
  }, [selectedModuleKey]);

  const runReport = async () => {
    if (!activeModule) return;
    try {
      setLoading(true);
      const res: any = await apiClient.get(`/admin/${activeModule.key}?limit=100`);
      let items = res.data || [];

      // Apply simple client-side filters
      if (filterStatus) {
        items = items.filter((item: any) => String(item.status).toLowerCase() === filterStatus.toLowerCase());
      }

      // Group and Aggregate logic
      if (groupBy) {
        const groups: Record<string, any[]> = {};
        items.forEach((item: any) => {
          const groupVal = String(item[groupBy] || "Unassigned");
          if (!groups[groupVal]) groups[groupVal] = [];
          groups[groupVal].push(item);
        });

        const groupedResults: any[] = [];
        const sumStats: Record<string, number> = {};

        Object.keys(groups).forEach((key) => {
          const groupItems = groups[key];
          let aggregateValue = 0;

          if (aggregateOp === "count") {
            aggregateValue = groupItems.length;
          } else if (aggregateOp === "sum" && aggregateField) {
            aggregateValue = groupItems.reduce((acc, curr) => acc + (Number(curr[aggregateField]) || 0), 0);
          } else if (aggregateOp === "avg" && aggregateField) {
            const sum = groupItems.reduce((acc, curr) => acc + (Number(curr[aggregateField]) || 0), 0);
            aggregateValue = groupItems.length ? sum / groupItems.length : 0;
          }

          groupedResults.push({
            group: key,
            aggregate: aggregateValue,
            itemCount: groupItems.length,
          });

          sumStats[key] = aggregateValue;
        });

        setReportData(groupedResults);
        setSummary(sumStats);
      } else {
        setReportData(items);
        
        // Calculate dynamic summary stats
        if (aggregateField) {
          const numericValues = items.map((item: any) => Number(item[aggregateField]) || 0);
          const total = numericValues.reduce((a: number, b: number) => a + b, 0);
          const avg = items.length ? total / items.length : 0;
          setSummary({
            "Total Sum": total,
            "Average Value": avg,
            "Total Records Count": items.length,
          });
        } else {
          setSummary({ "Total Records Count": items.length });
        }
      }
    } catch (err) {
      console.error("Failed to run dynamic report:", err);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    if (reportData.length === 0) return;
    let headers: string[] = [];
    let rows: string[] = [];

    if (groupBy) {
      headers = ["Group Category", `Aggregate (${aggregateOp} ${aggregateField || ""})`, "Items Count"];
      rows = reportData.map((r) => `"${r.group}",${r.aggregate},${r.itemCount}`);
    } else if (activeModule) {
      const selectedCols = activeModule.columns.filter((c) => columns.includes(c.key));
      headers = selectedCols.map((c) => c.label);
      rows = reportData.map((item) =>
        selectedCols.map((c) => JSON.stringify(item[c.key] || "")).join(",")
      );
    }

    const content = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `report_${selectedModuleKey}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Configuration Builder Panel */}
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle className="text-base font-semibold text-neutral-700 flex items-center space-x-2">
            <SlidersHorizontal size={16} />
            <span>Configure Report Parameters</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Target Module */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-semibold text-neutral-500">Report Subject</label>
              <Select
                value={selectedModuleKey}
                onChange={(e) => setSelectedModuleKey(e.target.value)}
                options={reportableModules.map((m) => ({ label: m.title, value: m.key }))}
              />
            </div>

            {/* Group By Option */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-semibold text-neutral-500">Group Records By</label>
              <Select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                options={[
                  { label: "-- No Grouping --", value: "" },
                  ...(activeModule?.columns.map((c) => ({ label: c.label, value: c.key })) || []),
                ]}
              />
            </div>

            {/* Aggregation Operator */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-semibold text-neutral-500">Aggregation Operation</label>
              <Select
                value={aggregateOp}
                onChange={(e: any) => setAggregateOp(e.target.value)}
                options={[
                  { label: "Count Records", value: "count" },
                  { label: "Sum Values", value: "sum" },
                  { label: "Average Value", value: "avg" },
                ]}
              />
            </div>

            {/* Target Aggregation Field */}
            <div className="flex flex-col space-y-1">
              <label className="text-xs font-semibold text-neutral-500">Target Field</label>
              <Select
                value={aggregateField}
                onChange={(e) => setAggregateField(e.target.value)}
                options={[
                  { label: "-- Choose Field --", value: "" },
                  ...(activeModule?.columns
                    .filter((c) => c.type === "number" || c.type === "rating")
                    .map((c) => ({ label: c.label, value: c.key })) || []),
                ]}
              />
            </div>
          </div>

          {/* Columns Selector checkboxes */}
          {!groupBy && activeModule && (
            <div className="border-t border-neutral-100 pt-4">
              <label className="text-xs font-semibold text-neutral-500 block mb-2">
                Include Data Columns
              </label>
              <div className="flex flex-wrap gap-4">
                {activeModule.columns.map((c) => (
                  <label key={c.key} className="flex items-center space-x-2 text-xs text-neutral-600 cursor-pointer">
                    <Checkbox
                      checked={columns.includes(c.key)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setColumns((prev) =>
                          checked ? [...prev, c.key] : prev.filter((item) => item !== c.key)
                        );
                      }}
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Trigger and Actions */}
          <div className="flex items-center justify-between border-t border-neutral-100 pt-4">
            <div className="flex items-center space-x-2">
              <Button onClick={runReport} disabled={loading}>
                {loading ? "Compiling..." : "Compile Report"}
              </Button>
              {reportData.length > 0 && (
                <>
                  <Button variant="outline" onClick={exportCSV} className="gap-1 bg-white">
                    <FileSpreadsheet size={14} />
                    Export CSV
                  </Button>
                  <Button variant="outline" onClick={() => window.print()} className="gap-1 bg-white">
                    <Printer size={14} />
                    Print Sheet
                  </Button>
                </>
              )}
            </div>
            <span className="text-xxs text-neutral-400">
              * Grouping runs count operations by default if no numeric target field is specified.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Report Summary Cards */}
      {reportData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Object.keys(summary).map((key, index) => (
            <Card key={index}>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-neutral-400 uppercase">
                  {key}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-neutral-800">
                  {typeof summary[key] === "number" ? summary[key].toFixed(2).replace(/\.00$/, "") : summary[key]}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Grid Results display */}
      {reportData.length > 0 && activeModule && (
        <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50">
                {groupBy ? (
                  <>
                    <th className="p-3 text-xs font-bold text-neutral-600 uppercase">Group Category</th>
                    <th className="p-3 text-xs font-bold text-neutral-600 uppercase">Aggregate Result Value</th>
                    <th className="p-3 text-xs font-bold text-neutral-600 uppercase">Total Items</th>
                  </>
                ) : (
                  activeModule.columns
                    .filter((c) => columns.includes(c.key))
                    .map((col) => (
                      <th key={col.key} className="p-3 text-xs font-bold text-neutral-600 uppercase">
                        {col.label}
                      </th>
                    ))
                )}
              </tr>
            </thead>
            <tbody>
              {reportData.map((row, index) => (
                <tr key={index} className="border-b border-neutral-100 hover:bg-neutral-50/50">
                  {groupBy ? (
                    <>
                      <td className="p-3 text-sm font-semibold text-neutral-800">{row.group}</td>
                      <td className="p-3 text-sm">
                        <Badge variant="default">{row.aggregate.toFixed(1).replace(/\.0$/, "")}</Badge>
                      </td>
                      <td className="p-3 text-sm text-neutral-500">{row.itemCount} records</td>
                    </>
                  ) : (
                    activeModule.columns
                      .filter((c) => columns.includes(c.key))
                      .map((col) => {
                        const val = row[col.key];
                        return (
                          <td key={col.key} className="p-3 text-sm text-neutral-600">
                            {col.type === "date" && val
                              ? new Date(val).toLocaleDateString()
                              : String(val ?? "")}
                          </td>
                        );
                      })
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
export default ReportBuilder;

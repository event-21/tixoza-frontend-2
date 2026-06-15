"use client";

import React, { useState, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import {
  Download,
  Printer,
  ChevronDown,
  ChevronUp,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { TableColumnConfig } from "../../../core/module-registry";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Checkbox } from "../../ui/checkbox";
import { Badge } from "../../ui/badge";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "../../ui/dropdown-menu";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

interface EnterpriseDataTableProps {
  columns: TableColumnConfig[];
  data: any[];
  totalCount: number;
  page: number;
  limit: number;
  onParamsChange: (params: {
    page: number;
    search: string;
    sortBy: string;
    sortOrder: "asc" | "desc";
    filters: Record<string, string>;
  }) => void;
  bulkActions?: Array<{ label: string; action: (ids: string[]) => void; variant?: "default" | "destructive" }>;
  rowActions?: Array<{ label: string; onClick: (item: any) => void; icon?: React.ReactNode; variant?: "default" | "destructive" }>;
  isLoading?: boolean;
}

export const EnterpriseDataTable: React.FC<EnterpriseDataTableProps> = ({
  columns,
  data,
  totalCount,
  page,
  limit,
  onParamsChange,
  bulkActions = [],
  rowActions = [],
  isLoading = false,
}) => {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>(
    columns.reduce((acc, col) => ({ ...acc, [col.key]: true }), {})
  );
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  // Debounce search input changes
  React.useEffect(() => {
    const timer = setTimeout(() => {
      onParamsChange({ page, search, sortBy, sortOrder, filters });
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Set up sorting triggers
  const handleSort = (key: string) => {
    const isAsc = sortBy === key && sortOrder === "asc";
    const nextOrder = isAsc ? "desc" : "asc";
    setSortBy(key);
    setSortOrder(nextOrder);
    onParamsChange({ page: 1, search, sortBy: key, sortOrder: nextOrder, filters });
  };

  const handlePageChange = (nextPage: number) => {
    onParamsChange({ page: nextPage, search, sortBy, sortOrder, filters });
  };

  // Map database definitions to TanStack Column structures
  const tableColumns = useMemo<ColumnDef<any>[]>(() => {
    const cols: ColumnDef<any>[] = [];

    // 1. Selection Checkbox Column
    if (bulkActions.length > 0) {
      cols.push({
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onChange={(e) => row.toggleSelected(e.target.checked)}
            aria-label="Select row"
          />
        ),
        enableSorting: false,
        enableHiding: false,
      });
    }

    // 2. Data Columns
    columns.forEach((col) => {
      cols.push({
        id: col.key,
        accessorKey: col.key,
        header: col.label,
        cell: ({ getValue, row }) => {
          const value = getValue();
          const item = row.original;

          if (col.type === "badge") {
            let variant: "default" | "secondary" | "success" | "warning" | "destructive" = "secondary";
            const valStr = String(value).toLowerCase();
            if (["active", "published", "completed", "true"].includes(valStr)) variant = "success";
            if (["pending", "draft", "warning"].includes(valStr)) variant = "warning";
            if (["suspended", "inactive", "error", "false"].includes(valStr)) variant = "destructive";

            return <Badge variant={variant}>{String(value)}</Badge>;
          }

          if (col.type === "rating") {
            const rating = Number(value) || 0;
            return (
              <div className="flex items-center space-x-1">
                <span className="font-semibold text-neutral-800 text-xs">{rating.toFixed(1)}</span>
                <span className="text-amber-500">★</span>
              </div>
            );
          }

          if (col.type === "date" && value) {
            try {
              return <span className="text-neutral-500 text-xs">{new Date(value as any).toLocaleDateString()}</span>;
            } catch {
              return String(value);
            }
          }

          if (col.type === "avatar") {
            return (
              <div className="h-7 w-7 rounded-full bg-brand-100 flex items-center justify-center text-xs font-semibold text-brand-700 uppercase">
                {String(value || "U").substring(0, 2)}
              </div>
            );
          }

          return <span className="text-neutral-700 text-sm">{String(value ?? "")}</span>;
        },
      });
    });

    // 3. Row Actions Dropdown Column
    if (rowActions.length > 0) {
      cols.push({
        id: "actions",
        header: () => <span className="print:hidden">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="text-right pr-6 print:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 cursor-pointer">
                    •••
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="right">
                  {rowActions.map((act, idx) => (
                    <DropdownMenuItem
                      key={idx}
                      onClick={() => act.onClick(item)}
                      className={act.variant === "destructive" ? "text-danger-500" : ""}
                    >
                      <div className="flex items-center space-x-2">
                        {act.icon}
                        <span>{act.label}</span>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
      });
    }

    return cols;
  }, [columns, bulkActions, rowActions]);

  // Instantiate TanStack Table state
  const table = useReactTable({
    data,
    columns: tableColumns,
    state: {
      columnVisibility,
      rowSelection,
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
  });

  // --- Exports ---
  const exportToCSV = () => {
    const headers = columns.map((c) => c.label).join(",");
    const rows = data.map((item) =>
      columns.map((c) => `"${String(item[c.key] || "").replace(/"/g, '""')}"`).join(",")
    );
    const content = [headers, ...rows].join("\n");
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToExcel = () => {
    // Generate native xlsx sheet using XLSX library
    const ws = XLSX.utils.json_to_sheet(
      data.map((item) => {
        const rowObj: Record<string, any> = {};
        columns.forEach((c) => {
          rowObj[c.label] = item[c.key];
        });
        return rowObj;
      })
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    XLSX.writeFile(wb, `export_${Date.now()}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const headers = columns.map((c) => c.label);
    const rows = data.map((item) => columns.map((c) => String(item[c.key] || "")));

    doc.text("Enterprise Report Sheet", 14, 15);
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 20,
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [79, 70, 229] }, // Brand color fill
    });
    doc.save(`export_${Date.now()}.pdf`);
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  // Selected row array extraction
  const selectedRowIds = Object.keys(rowSelection).filter((k) => rowSelection[k]);

  return (
    <div className="space-y-4 print:space-y-0">
      {/* 1. Header controls and operations */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
        <div className="flex flex-1 items-center space-x-2 max-w-sm">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
            <Input
              placeholder="Search records..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white"
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Column Toggler */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1 text-neutral-600 bg-white">
                <SlidersHorizontal size={14} />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="right">
              <DropdownMenuLabel>Visible Columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {columns.map((col) => (
                <DropdownMenuItem
                  key={col.key}
                  onClick={(e: any) => {
                    e.preventDefault();
                    setColumnVisibility((prev) => ({
                      ...prev,
                      [col.key]: !prev[col.key],
                    }));
                  }}
                  className="flex items-center justify-between"
                >
                  <span>{col.label}</span>
                  {columnVisibility[col.key] !== false && <span className="text-brand-500 font-bold">✓</span>}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Export Toggler */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-1 text-neutral-600 bg-white">
                <Download size={14} />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="right">
              <DropdownMenuItem onClick={exportToCSV}>CSV Export</DropdownMenuItem>
              <DropdownMenuItem onClick={exportToExcel}>Excel Export (XLSX)</DropdownMenuItem>
              <DropdownMenuItem onClick={exportToPDF}>PDF Report</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="h-9 gap-1 text-neutral-600 bg-white"
          >
            <Printer size={14} />
            Print
          </Button>
        </div>
      </div>

      {/* 2. Bulk Action Overlay Panel */}
      {selectedRowIds.length > 0 && bulkActions.length > 0 && (
        <div className="flex items-center justify-between p-3 bg-brand-50 border border-brand-200 rounded-lg animate-in fade-in slide-in-from-top-2 duration-150 print:hidden">
          <span className="text-xs font-semibold text-brand-800">
            {selectedRowIds.length} records selected
          </span>
          <div className="flex items-center space-x-2">
            {bulkActions.map((act, index) => (
              <Button
                key={index}
                size="sm"
                variant={act.variant || "default"}
                onClick={() => {
                  act.action(selectedRowIds);
                  setRowSelection({}); // clear selected state
                }}
              >
                {act.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* 3. Primary TanStack Table Render */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-neutral-200 bg-neutral-50">
                  {headerGroup.headers.map((header) => {
                    const colConfig = columns.find((c) => c.key === header.id);
                    const isSortable = colConfig?.sortable;
                    return (
                      <th
                        key={header.id}
                        onClick={() => isSortable && handleSort(header.id)}
                        className={`p-3 text-xs font-bold text-neutral-600 tracking-wider select-none ${
                          isSortable ? "cursor-pointer hover:bg-neutral-100/50" : ""
                        }`}
                      >
                        <div className="flex items-center space-x-1">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {isSortable && sortBy === header.id && (
                            sortOrder === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={tableColumns.length} className="p-8 text-center text-sm text-neutral-400">
                    Loading records from database...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={tableColumns.length} className="p-8 text-center text-sm text-neutral-400">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`border-b border-neutral-100 hover:bg-neutral-50/50 transition-colors ${
                      row.getIsSelected() ? "bg-brand-50/20" : ""
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="p-3 text-sm">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Footer Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 print:hidden">
          <span className="text-xs text-neutral-500">
            Showing Page <span className="font-semibold">{page}</span> of{" "}
            <span className="font-semibold">{totalPages}</span>
          </span>
          <div className="flex items-center space-x-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => handlePageChange(page - 1)}
              className="h-8 px-2 bg-white"
            >
              <ChevronLeft size={14} />
            </Button>
            {Array.from({ length: totalPages }).map((_, idx) => {
              const p = idx + 1;
              const isCurrent = p === page;
              return (
                <Button
                  key={p}
                  size="sm"
                  variant={isCurrent ? "default" : "outline"}
                  onClick={() => handlePageChange(p)}
                  className="h-8 w-8 bg-white"
                >
                  {p}
                </Button>
              );
            })}
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => handlePageChange(page + 1)}
              className="h-8 px-2 bg-white"
            >
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
export default EnterpriseDataTable;

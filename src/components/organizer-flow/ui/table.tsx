"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx, ErrorState, Skeleton } from "./kit";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  /** Cell content */
  cell: (row: T) => React.ReactNode;
  /** Tailwind width/alignment for the column, e.g. "w-[180px]" or "text-right" */
  className?: string;
}

/**
 * Table with the design's gradient header row. Scrolls sideways on narrow screens instead of squashing columns.
 * `loading`, `error` and `empty` replace the body, so every table has the same states.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  error,
  onRetry,
  empty,
  minWidth = 900,
  onRowClick,
  caption,
  head = "gradient",
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: React.ReactNode;
  minWidth?: number;
  /** Makes the whole row open something; cells with their own buttons should stop propagation. */
  onRowClick?: (row: T) => void;
  caption: string;
  /** Header row look: the brand gradient (default) or the soft pink of the scanner, orders and reviews tables. */
  head?: "gradient" | "soft";
}) {
  const body = () => {
    if (loading) {
      return Array.from({ length: 4 }, (_, i) => (
        <tr key={i} className="border-t border-[#EEEEEE] first:border-t-0">
          {columns.map((c) => (
            <td key={c.key} className="px-6 py-5">
              <Skeleton className="h-4 w-3/4" />
            </td>
          ))}
        </tr>
      ));
    }
    if (error) {
      return (
        <tr>
          <td colSpan={columns.length}>
            <ErrorState error={error} onRetry={onRetry} />
          </td>
        </tr>
      );
    }
    if (!rows?.length) {
      return (
        <tr>
          <td colSpan={columns.length}>{empty ?? <p className="px-6 py-14 text-center text-sm text-body">Nothing here yet.</p>}</td>
        </tr>
      );
    }
    return rows.map((row) => (
      <tr
        key={rowKey(row)}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={cx("border-t border-[#EEEEEE] transition-colors first:border-t-0 hover:bg-page", onRowClick && "cursor-pointer")}
      >
        {columns.map((c) => (
          <td key={c.key} className={cx("px-6 py-4 align-middle text-sm text-ink", c.className)}>
            {c.cell(row)}
          </td>
        ))}
      </tr>
    ));
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth }}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className={head === "soft" ? "bg-blush" : "bg-[linear-gradient(90deg,#421824_0%,#C73F50_100%)]"}>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cx("h-[46px] whitespace-nowrap px-6 text-[11px] font-bold uppercase tracking-[0.06em]", head === "soft" ? "text-ink" : "text-white", c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody aria-busy={loading || undefined}>{body()}</tbody>
        </table>
      </div>
    </div>
  );
}

/** Client-side page of `rows`. */
export function usePage<T>(rows: T[] | undefined, pageSize: number, page: number) {
  const total = rows?.length ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * pageSize;
  return { slice: rows?.slice(start, start + pageSize) ?? [], total, pages, current, from: total ? start + 1 : 0, to: Math.min(start + pageSize, total) };
}

/** "Showing 1–6 of 7 events" and numbered pages. Hidden when everything fits on one page and `alwaysShowCount` is off. */
export function Pagination({
  from,
  to,
  total,
  noun,
  page,
  pages,
  onPage,
}: {
  from: number;
  to: number;
  total: number;
  /** Plural noun, e.g. "events" */
  noun: string;
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  if (!total) return null;
  const btn = "grid size-8 place-items-center rounded-lg text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 cursor-pointer";
  // At most 5 numbers around the current page.
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => first + i);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
      <p className="text-[13px] text-body">
        Showing {from}–{to} of {total.toLocaleString("en-IN")} {noun}
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className={cx(btn, "border border-line-neutral bg-white text-ink")}>
            <ChevronLeft className="size-4" />
          </button>
          {numbers.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onPage(n)}
              aria-current={n === page ? "page" : undefined}
              className={cx(btn, n === page ? "bg-[linear-gradient(90deg,#421824_0%,#C73F50_100%)] text-white" : "border border-line-neutral bg-white text-ink hover:bg-page")}
            >
              {n}
            </button>
          ))}
          <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page" className={cx(btn, "border border-line-neutral bg-white text-ink")}>
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  );
}

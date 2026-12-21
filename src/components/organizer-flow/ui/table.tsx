"use client";

import React, { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx, ErrorState, Skeleton } from "./kit";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  /** Cell content */
  cell: (row: T) => React.ReactNode;
  /** Tailwind width/alignment for the column, e.g. "w-[180px]" or "text-right" */
  className?: string;
  /** Phone cards: "full" puts the value under its label at full width (long text); "hide" leaves the column out. */
  mobile?: "full" | "hide";
}

/**
 * Table with the design's gradient header row; scrolls sideways on tablets instead of squashing columns.
 * On phones each row is a card instead: the first column as its title, the others as "label · value" lines and
 * the `actions` column along the bottom. `loading`, `error` and `empty` replace the body in both layouts.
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
        <tr key={i} className="border-t border-hex-eeeeee first:border-t-0">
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
        className={cx("border-t border-hex-eeeeee transition-colors first:border-t-0 hover:bg-page", onRowClick && "cursor-pointer")}
      >
        {columns.map((c) => (
          <td key={c.key} className={cx("px-6 py-4 align-middle text-sm text-ink", c.className)}>
            {c.cell(row)}
          </td>
        ))}
      </tr>
    ));
  };

  const [titleCol, ...restCols] = columns.filter((c) => c.mobile !== "hide");
  const actionsCol = restCols.find((c) => c.key === "actions");
  const detailCols = restCols.filter((c) => c !== actionsCol);

  const cards = () => {
    if (loading) {
      return (
        <ul aria-label={`Loading ${caption}`} className="space-y-2.5">
          {[0, 1, 2].map((i) => (
            <li key={i} className="space-y-2.5 rounded-xl border border-line bg-surface p-3.5">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </li>
          ))}
        </ul>
      );
    }
    if (error) return <ErrorState error={error} onRetry={onRetry} />;
    if (!rows?.length) return <div className="rounded-xl border border-line bg-surface">{empty ?? <p className="px-6 py-14 text-center text-sm text-body">Nothing here yet.</p>}</div>;
    return (
      <ul aria-label={caption} className="space-y-2.5">
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cx("rounded-xl border border-line bg-surface p-3.5 text-[13px] text-ink", onRowClick && "cursor-pointer active:bg-page")}
          >
            {titleCol && <div className="text-[15px] font-semibold leading-5">{titleCol.cell(row)}</div>}
            {detailCols.length > 0 && (
              <dl className="mt-2 space-y-1.5">
                {detailCols.map((c) =>
                  c.mobile === "full" ? (
                    <div key={c.key}>
                      <dt className="text-xs text-body">{c.header}</dt>
                      <dd className="mt-0.5 break-words">{c.cell(row)}</dd>
                    </div>
                  ) : (
                    <div key={c.key} className="flex items-center justify-between gap-3">
                      <dt className="shrink-0 text-xs text-body">{c.header}</dt>
                      <dd className="min-w-0 text-right">{c.cell(row)}</dd>
                    </div>
                  ),
                )}
              </dl>
            )}
            {actionsCol && <div className="mt-2.5 flex justify-end border-t border-hex-f1f1f3 pt-2.5">{actionsCol.cell(row)}</div>}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
    <div className="md:hidden">{cards()}</div>
    <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left" style={{ minWidth }}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className={head === "soft" ? "bg-blush" : "bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]"}>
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
    </>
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

/** Active page: the brand gradient used by primary buttons. */
const ACTIVE = "bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] shadow-[0_4px_12px_-4px_rgba(199,63,80,0.5)]";
/** ‹ › in the brand red with a soft pink border; greyed out (disabled) at the first and last page. */
const ARROW = "border border-rose-200 bg-surface text-brand-accent hover:bg-blush";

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
  const root = useRef<HTMLDivElement>(null);
  if (!total) return null;
  const btn = "grid size-8 place-items-center rounded-lg text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 cursor-pointer";
  // At most 5 numbers around the current page; phones show the 3 nearest so the row fits beside the count.
  const first = Math.max(1, Math.min(page - 2, pages - 4));
  const numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => first + i);
  const phoneFirst = Math.max(1, Math.min(page - 1, pages - 2));
  const onPhone = (n: number) => n >= phoneFirst && n < phoneFirst + 3;

  /** Changes page, then brings the list's card back into view when its top has scrolled away (long lists on phones). */
  const go = (n: number) => {
    onPage(n);
    requestAnimationFrame(() => {
      const card = root.current?.parentElement;
      if (!card) return;
      const top = card.getBoundingClientRect().top;
      // 76px: the sticky site header (60px) plus breathing room.
      if (top < 0) window.scrollTo({ top: window.scrollY + top - 76, behavior: "smooth" });
    });
  };

  return (
    // Phones: one row, "1–7 of 23 orders" left and ‹ 1 2 3 › right; larger screens add "Showing" and up to 5 pages.
    <div ref={root} className="flex items-center justify-between gap-3 pt-4 sm:flex-wrap">
      <p className="min-w-0 text-[13px] text-body">
        <span className="hidden sm:inline">Showing </span>
        {from}–{to} of {total.toLocaleString("en-IN")} {noun}
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => go(page - 1)} disabled={page <= 1} aria-label="Previous page" className={cx(btn, ARROW)}>
            <ChevronLeft className="size-4" />
          </button>
          {numbers.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => go(n)}
              aria-current={n === page ? "page" : undefined}
              className={cx(
                onPhone(n) ? btn : btn.replace("grid ", "hidden sm:grid "),
                n === page ? cx(ACTIVE, "font-semibold text-white") : "border border-line-neutral bg-surface text-ink hover:bg-blush",
              )}
            >
              {n}
            </button>
          ))}
          <button type="button" onClick={() => go(page + 1)} disabled={page >= pages} aria-label="Next page" className={cx(btn, ARROW)}>
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </div>
  );
}

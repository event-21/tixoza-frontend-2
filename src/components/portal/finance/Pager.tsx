import React from "react";

/** Previous, the current page of the total, Next. Used by the bookings and ledger tables. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  const edge = "h-[22px] rounded bg-blush px-2.5 enabled:cursor-pointer enabled:hover:bg-hex-ffe4e6 disabled:text-hex-a79a9d";
  return (
    <nav aria-label="Pagination" className="flex items-center gap-2 text-[11px] font-semibold text-ink">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={edge}>
        Previous
      </button>
      <span aria-current="page">
        Page {page} of {Math.max(pages, 1)}
      </span>
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={edge}>
        Next
      </button>
    </nav>
  );
}

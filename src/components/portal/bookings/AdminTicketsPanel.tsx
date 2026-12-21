"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { Pager } from "@/components/portal/finance/Pager";
import { Badge } from "@/components/portal/ui/DetailKit";
import { DataState } from "@/components/portal/ui/DataState";
import { count, shortId, toTicketRow } from "@/lib/portal/moneyAdapters";
import { useAdminTickets } from "@/lib/portal/moneyQueries";

const STATUS = { active: { label: "Active", tone: "success" }, used: { label: "Used", tone: "info" }, voided: { label: "Voided", tone: "danger" } } as const;
const PER_PAGE = 10;

/** Admin Tickets list (`admins/tickets/`), a tab on Bookings. */
export function AdminTicketsPanel() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const term = useDeferredValue(search.trim());
  const query = useAdminTickets(true, { search: term, status });
  const rows = useMemo(() => (query.data ?? []).map(toTicketRow), [query.data]);
  const pages = Math.ceil(rows.length / PER_PAGE);
  const current = Math.min(page, Math.max(pages, 1));

  return (
    <section className="mt-8 overflow-hidden rounded-xl bg-surface shadow-[0_1px_4px_rgba(19,27,46,0.06)]" aria-label="All tickets">
      <div className="flex flex-col gap-3 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold leading-6 text-foreground">All Tickets</h2>
          <p className="text-[13px] leading-[18px] text-body">Every issued ticket and its check-in state</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-[30px] w-full items-center gap-2 rounded-lg bg-blush px-2.5 sm:w-[260px]">
            <Search className="size-4 shrink-0 text-body" />
            <span className="sr-only">Search tickets</span>
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tickets..."
              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-body"
            />
          </label>
          <Dropdown
            aria-label="Ticket status"
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            placeholder="All Statuses"
            options={Object.entries(STATUS).map(([value, s]) => ({ value, label: s.label }))}
            align="end"
            className="w-[130px] h-[30px] rounded-lg bg-blush pl-3 pr-2 text-sm font-medium text-ink"
          />
        </div>
      </div>
      <DataState query={query} empty={!rows.length} emptyLabel="No tickets found">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead className="bg-blush text-[11px] uppercase tracking-[0.06em] text-body">
              <tr>
                <th className="px-6 py-2.5 text-left font-semibold">Ticket ID</th>
                <th className="py-2.5 text-left font-semibold">Type</th>
                <th className="py-2.5 text-left font-semibold">Buyer</th>
                <th className="py-2.5 text-left font-semibold">Status</th>
                <th className="py-2.5 text-left font-semibold">Check-in</th>
                <th className="py-2.5 pr-6 text-left font-semibold">Scanned By</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice((current - 1) * PER_PAGE, current * PER_PAGE).map((t) => {
                const s = STATUS[t.status as keyof typeof STATUS];
                return (
                  <tr key={t.uuid} className="border-t border-hex-f4f4f5">
                    <td className="px-6 py-3 font-['Roboto_Mono',monospace] text-xs text-brand-accent">{shortId(t.uuid)}</td>
                    <td className="font-medium text-foreground">{t.name}</td>
                    <td className="text-body">{t.buyer}</td>
                    <td>{s ? <Badge tone={s.tone}>{s.label}</Badge> : t.status || "—"}</td>
                    <td className="text-body">{t.checkedIn}</td>
                    <td className="pr-6 text-body">{t.scannedBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3">
          <p className="text-[11px] text-body">{count(rows.length)} tickets</p>
          <Pager page={current} pages={pages} onPage={setPage} />
        </div>
      </DataState>
    </section>
  );
}

"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, Search } from "lucide-react";
import { Badge, Crumbs, PAGE, Panel } from "@/components/portal/ui/DetailKit";
import { DataState } from "@/components/portal/ui/DataState";
import { ModalButton, StatTile } from "@/components/portal/ui/Modal";
import { approveRefund, rejectRefund } from "@/lib/api/admin";
import { ORGANIZER_BOOKINGS, ORGANIZER_FINANCE } from "@/lib/organizer";
import { REFUND_TYPE, scalarTiles, toRefundRow, type RefundRow } from "@/lib/portal/moneyAdapters";
import { useMoneyRefresh, usePendingRefunds, useRefundAnalytics } from "@/lib/portal/moneyQueries";
import { ConfirmActionModal } from "./ConfirmActionModal";

export function RefundsView() {
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search.trim());
  const analytics = useRefundAnalytics(true);
  const query = usePendingRefunds(true, { refund_type: type, search: term });
  const refresh = useMoneyRefresh();
  const rows = useMemo(() => (query.data ?? []).map(toRefundRow), [query.data]);
  const tiles = useMemo(() => scalarTiles(analytics.data), [analytics.data]);
  const [open, setOpen] = useState<{ row: RefundRow; reject: boolean } | null>(null);

  const decide = useMutation({
    mutationFn: ({ text }: { text: string }) => (open!.reject ? rejectRefund(open!.row.id, { rejection_reason: text }) : approveRefund(open!.row.id)),
    onSuccess: () => {
      toast.success(open!.reject ? `Refund rejected for ${open!.row.order}` : `Refund approved for ${open!.row.order}`);
      void refresh();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "That action didn't go through"),
  });

  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Finance", href: ORGANIZER_FINANCE }, { label: "Refunds" }]} />
      <h1 className="mt-5 text-2xl font-bold leading-[30px] tracking-tight text-zinc-900">Refund Requests</h1>
      <p className="mt-1 text-[13px] leading-5 text-[#6C6C6C]">Approve or reject refunds waiting for review. Approving processes the refund straight away.</p>

      {tiles.length > 0 && (
        <section className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6" aria-label="Refund analytics">
          {tiles.slice(0, 12).map((t) => (
            <StatTile key={t.label} label={t.label} value={t.value} />
          ))}
        </section>
      )}
      {analytics.isError && <p className="mt-3 text-xs text-[#BE123C]">Refund analytics couldn&apos;t be loaded.</p>}

      <Panel
        title="Pending Requests"
        className="mt-5"
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <label className="flex h-[30px] w-[190px] items-center gap-2 rounded-lg bg-[#FFF1F2] px-2.5">
              <Search className="size-4 shrink-0 text-[#6C6C6C]" />
              <span className="sr-only">Search refunds</span>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#6C6C6C]" />
            </label>
            <span className="relative flex h-[30px] w-[160px] items-center rounded-lg bg-[#FFF1F2] text-sm">
              <select aria-label="Refund type" value={type} onChange={(e) => setType(e.target.value)} className="size-full appearance-none rounded-lg bg-transparent pl-3 pr-6 font-medium outline-none cursor-pointer">
                <option value="">All Types</option>
                {Object.entries(REFUND_TYPE).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-[#6C6C6C]" />
            </span>
          </div>
        }
      >
        <DataState query={query} empty={!rows.length} emptyLabel="No refunds are waiting for review">
          <ul>
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 border-t border-zinc-100 px-5 py-4 first:border-t-0 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`${ORGANIZER_BOOKINGS}/${encodeURIComponent(r.order)}`} className="font-['Roboto_Mono',monospace] text-xs font-semibold text-brand-accent hover:underline">
                      {r.order}
                    </Link>
                    <Badge tone="warning">{r.type}</Badge>
                  </div>
                  <p className="mt-1 text-[13px] font-medium text-zinc-900">
                    {r.event} • {r.organizer}
                  </p>
                  <p className="mt-0.5 break-words text-xs text-[#6C6C6C]">
                    {r.buyer} • {r.date}
                    {r.by && ` • Started by ${r.by}`}
                  </p>
                  {r.reason && <p className="mt-0.5 break-words text-xs text-[#6C6C6C]">Reason: {r.reason}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <div className="mr-2">
                    <div className="text-base font-bold text-zinc-900">{r.amount}</div>
                    <div className="text-[11px] text-[#6C6C6C]">Organizer liability {r.liability}</div>
                  </div>
                  <ModalButton variant="primary" className="!h-8" onClick={() => setOpen({ row: r, reject: false })}>
                    Approve
                  </ModalButton>
                  <ModalButton className="!h-8 text-[#BA1A1A]" onClick={() => setOpen({ row: r, reject: true })}>
                    Reject
                  </ModalButton>
                </div>
              </li>
            ))}
          </ul>
        </DataState>
      </Panel>

      {open && (
        <ConfirmActionModal
          key={`${open.row.id}-${open.reject}`}
          title={open.reject ? `Reject the refund for ${open.row.order}?` : `Approve the refund for ${open.row.order}?`}
          subtitle={open.reject ? "The buyer stays charged and the order stays as it is." : "The refund is processed straight away. This can't be undone."}
          confirmLabel={open.reject ? "Reject Refund" : "Approve Refund"}
          danger={open.reject}
          tone={open.reject ? "red" : "amber"}
          reasonLabel={open.reject ? "Rejection reason" : undefined}
          pending={decide.isPending}
          onClose={() => setOpen(null)}
          onConfirm={(text) => decide.mutateAsync({ text })}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <StatTile label="Refund amount" value={open.row.amount} />
            <StatTile label="Organizer liability" value={open.row.liability} />
          </div>
        </ConfirmActionModal>
      )}
    </div>
  );
}

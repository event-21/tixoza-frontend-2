"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, RefreshCcw, Search } from "lucide-react";
import { Badge, Crumbs, OUTLINE, PAGE, Panel } from "@/components/portal/ui/DetailKit";
import { DataState } from "@/components/portal/ui/DataState";
import { ModalButton, StatTile } from "@/components/portal/ui/Modal";
import { approveWithdrawal, failWithdrawal, processWithdrawal, rejectWithdrawal, settleWithdrawal } from "@/lib/api/admin";
import { ADMIN_FINANCE } from "@/lib/organizer";
import { toWithdrawalRow, WITHDRAWAL_ACTIONS, WITHDRAWAL_STATUS, type WithdrawalAction, type WithdrawalRow } from "@/lib/portal/moneyAdapters";
import { useAdminWithdrawals, useMoneyRefresh } from "@/lib/portal/moneyQueries";
import { ConfirmActionModal } from "./ConfirmActionModal";

const failed = (err: unknown, fallback: string) => toast.error(err instanceof Error ? err.message : fallback);

const ACTIONS: Record<WithdrawalAction, { button: string; title: string; subtitle: string; danger?: boolean; reasonLabel?: string; noteLabel?: string }> = {
  approve: { button: "Approve", title: "Approve this withdrawal?", subtitle: "This moves the amount from the organizer's balance into escrow." },
  reject: { button: "Reject", title: "Reject this withdrawal?", subtitle: "Any amount held in escrow goes back to the organizer.", danger: true, reasonLabel: "Rejection reason" },
  processing: { button: "Mark Processing", title: "Mark as processing?", subtitle: "Use this once the bank transfer has been started.", noteLabel: "Razorpay payout ID" },
  settle: { button: "Settle", title: "Settle this withdrawal?", subtitle: "Use this once the bank has confirmed the transfer. This can't be undone." },
  fail: { button: "Mark Failed", title: "Mark as failed?", subtitle: "The funds go back to the organizer so they can request again.", danger: true, reasonLabel: "Failure reason" },
};

const run = (action: WithdrawalAction, id: string, text: string) => {
  switch (action) {
    case "approve":
      return approveWithdrawal(id);
    case "reject":
      return rejectWithdrawal(id, { rejection_reason: text });
    case "processing":
      return processWithdrawal(id, text || undefined);
    case "settle":
      return settleWithdrawal(id);
    case "fail":
      return failWithdrawal(id, { failure_reason: text });
  }
};

function AdminPayouts() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const term = useDeferredValue(search.trim());
  const query = useAdminWithdrawals(true, { status, search: term });
  const refresh = useMoneyRefresh();
  const rows = useMemo(() => (query.data ?? []).map(toWithdrawalRow), [query.data]);
  const [open, setOpen] = useState<{ row: WithdrawalRow; action: WithdrawalAction } | null>(null);
  const act = useMutation({
    mutationFn: ({ text }: { text: string }) => run(open!.action, open!.row.id, text),
    onSuccess: () => {
      toast.success(`${ACTIONS[open!.action].button}: done for ${open!.row.organizer}`);
      void refresh();
    },
    onError: (err) => failed(err, "That action didn't go through"),
  });

  return (
    <Panel
      title="Withdrawal Requests"
      className="mt-5"
      action={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <label className="flex h-[30px] w-[190px] items-center gap-2 rounded-lg bg-[#FFF1F2] px-2.5">
            <Search className="size-4 shrink-0 text-[#6C6C6C]" />
            <span className="sr-only">Search organizers</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Organizer name or email" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[#6C6C6C]" />
          </label>
          <span className="relative flex h-[30px] w-[130px] items-center rounded-lg bg-[#FFF1F2] text-sm">
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="size-full appearance-none rounded-lg bg-transparent pl-3 pr-6 font-medium outline-none cursor-pointer">
              <option value="">All Statuses</option>
              {Object.entries(WITHDRAWAL_STATUS).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-[#6C6C6C]" />
          </span>
        </div>
      }
    >
      <DataState query={query} empty={!rows.length} emptyLabel="No withdrawal requests">
        <ul>
          {rows.map((w) => (
            <li key={w.id} className="flex flex-col gap-3 border-t border-zinc-100 px-5 py-4 first:border-t-0 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-semibold text-zinc-900">{w.organizer}</span>
                  <Badge tone={w.tone}>{w.statusLabel}</Badge>
                </div>
                <p className="mt-0.5 break-words text-xs text-[#6C6C6C]">
                  {w.email && `${w.email} • `}Requested {w.requested}
                  {w.payoutId && ` • Payout ${w.payoutId}`}
                </p>
                {w.reason && <p className="mt-0.5 text-xs text-[#BE123C]">{w.reason}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                <span className="mr-2 text-base font-bold text-zinc-900">{w.amount}</span>
                {(w.status ? WITHDRAWAL_ACTIONS[w.status] : []).map((action) => (
                  <ModalButton key={action} variant={ACTIONS[action].danger ? "outline" : "primary"} onClick={() => setOpen({ row: w, action })} className={`!h-8 ${ACTIONS[action].danger ? "text-[#BA1A1A]" : ""}`}>
                    {ACTIONS[action].button}
                  </ModalButton>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </DataState>
      {open && (
        <ConfirmActionModal
          key={`${open.row.id}-${open.action}`}
          {...ACTIONS[open.action]}
          confirmLabel={ACTIONS[open.action].button}
          pending={act.isPending}
          onClose={() => setOpen(null)}
          onConfirm={(text) => act.mutateAsync({ text })}
        >
          <div className="grid grid-cols-2 gap-2.5">
            <StatTile label="Organizer" value={open.row.organizer} />
            <StatTile label="Amount" value={open.row.amount} />
          </div>
        </ConfirmActionModal>
      )}
    </Panel>
  );
}

export function PayoutsView() {
  const refresh = useMoneyRefresh();
  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Finance", href: ADMIN_FINANCE }, { label: "Payouts" }]} />
      <section className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-zinc-900">Payouts</h1>
          <p className="mt-1 text-[13px] leading-5 text-[#6C6C6C]">Review organizer withdrawals and track each transfer.</p>
        </div>
        <button type="button" onClick={() => void refresh()} className={OUTLINE}>
          <RefreshCcw className="size-4" /> Refresh
        </button>
      </section>
      <AdminPayouts />
    </div>
  );
}

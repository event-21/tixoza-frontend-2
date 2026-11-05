"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, HandCoins, RefreshCcw, Search, Trash2 } from "lucide-react";
import { Badge, Crumbs, OUTLINE, PAGE, Panel, Stat } from "@/components/portal/ui/DetailKit";
import { BackendNotice, DataState } from "@/components/portal/ui/DataState";
import { Field, ModalButton, StatTile, TextInput } from "@/components/portal/ui/Modal";
import { approveWithdrawal, failWithdrawal, processWithdrawal, rejectWithdrawal, settleWithdrawal } from "@/lib/api/admin";
import { ApiError, apiFieldErrors } from "@/lib/api/client";
import { createWithdrawal, deleteWithdrawal, type OrganizerProfile, type WithdrawalRefusal } from "@/lib/api/organizers";
import { ORGANIZER_FINANCE, ORGANIZER_PROFILE } from "@/lib/organizer";
import { inr, inrOf, organizerBalance, shortId, toWithdrawalRow, WITHDRAWAL_ACTIONS, WITHDRAWAL_STATUS, type WithdrawalAction, type WithdrawalRow } from "@/lib/portal/moneyAdapters";
import { useAdminWithdrawals, useMoneyRefresh, useMyOrganizer, useOrganizerBalance, useWithdrawals } from "@/lib/portal/moneyQueries";
import { maskTail } from "@/lib/security";
import { usePortalRole } from "@/lib/session";
import { validate, withdrawalSchema } from "@/lib/validation";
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

const refusalOf = (err: unknown): WithdrawalRefusal | null => {
  if (!(err instanceof ApiError) || err.status !== 400 || !err.body || typeof err.body !== "object") return null;
  const body = err.body as WithdrawalRefusal;
  return "balance" in body ? body : null;
};

const ACCOUNT_PROBLEM = {
  not_started: "Add your bank details to receive withdrawals.",
  pending: "Your payout account is waiting for verification, so withdrawals are paused.",
  failed: "Your payout account failed verification. Check your bank details and save them again.",
};

/** Blocks on what `payout_status` says. If the status is missing, only a missing account blocks: the server decides the rest. */
function accountProblem(organizer: OrganizerProfile | undefined) {
  if (!organizer) return "";
  const status = organizer.payout_status;
  if (!organizer.payout_account) return status === "verified" ? "" : ACCOUNT_PROBLEM.not_started;
  return !status || status === "verified" ? "" : ACCOUNT_PROBLEM[status];
}

/** Only a number that ends in digits can be masked into something a person recognises. */
const payoutTarget = (account: OrganizerProfile["payout_account"]) => (account && /\d{4}$/.test(account.account_number ?? "") ? `${account.bank_name ?? ""} ${maskTail(account.account_number)}`.trim() : "");

function OrganizerPayouts() {
  const balance = useOrganizerBalance(true);
  const list = useWithdrawals(true);
  const organizer = useMyOrganizer(true);
  const refresh = useMoneyRefresh();
  const [amount, setAmount] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [refusal, setRefusal] = useState<WithdrawalRefusal | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [removing, setRemoving] = useState<WithdrawalRow | null>(null);
  const money = organizerBalance(balance.data);
  const rows = useMemo(() => (list.data ?? []).map(toWithdrawalRow), [list.data]);
  const paidTo = payoutTarget(organizer.data?.payout_account);
  // Withdrawable is what the server checks against; the balance is still an upper bound if it's missing.
  const limit = money.withdrawable ?? money.balance;
  const noFunds = limit !== null && limit <= 0 ? "You have nothing to withdraw yet. Earnings become withdrawable after your events end." : "";
  const accountIssue = accountProblem(organizer.data);
  const blocked = accountIssue || noFunds;

  const create = useMutation({
    mutationFn: (value: number) => createWithdrawal({ amount: value }),
    onSuccess: () => {
      toast.success("Withdrawal requested");
      setAmount("");
      setRefusal(null);
      void refresh();
    },
    onError: (err) => {
      const refused = refusalOf(err);
      setRefusal(refused);
      const field = apiFieldErrors(err).amount;
      if (field) setFieldError(field);
      if (!refused && !field) failed(err, "The withdrawal couldn't be requested");
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteWithdrawal(id),
    onSuccess: () => {
      toast.success("Withdrawal request removed");
      void refresh();
    },
    onError: (err) => failed(err, "The request couldn't be removed"),
  });

  const request = (e: React.FormEvent) => {
    e.preventDefault();
    const checked = validate(withdrawalSchema, { amount });
    if (!checked.ok) return setFieldError(checked.errors.amount ?? "Enter a valid amount");
    if (limit !== null && checked.data.amount > limit) return setFieldError(`That's above your withdrawable balance of ${inr(limit)}`);
    setFieldError("");
    setRefusal(null);
    setConfirming(checked.data.amount);
  };

  return (
    <>
      <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Balance">
        <Stat label="Current Balance" value={inr(money.balance)} note="Your ledger balance" />
        <Stat label="Withdrawable" value={inr(money.withdrawable)} note="Credits from ended events" />
        <Stat label="Total Withdrawn" value={inr(money.withdrawn)} note="To date" tone="warning" />
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr] lg:items-start">
        <Panel title="Request a Withdrawal">
          <form onSubmit={request} noValidate className="space-y-3 p-5">
            {accountIssue && (
              <BackendNotice>
                {accountIssue}{" "}
                <Link href={ORGANIZER_PROFILE} className="font-semibold underline">
                  Complete your payout account
                </Link>
              </BackendNotice>
            )}
            {noFunds && <BackendNotice>{noFunds}</BackendNotice>}
            <Field label="Amount (₹)" required>
              <TextInput
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setFieldError("");
                }}
                aria-invalid={!!fieldError}
                placeholder="10000"
              />
            </Field>
            {fieldError && (
              <p role="alert" className="text-xs font-medium text-[#BA1A1A]">
                {fieldError}
              </p>
            )}
            {refusal && (
              <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-900">
                <p className="font-medium">{refusal.detail}</p>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  {(
                    [
                      ["Withdrawable balance", refusal.balance],
                      ["Minimum payout", refusal.min_required],
                      ["Short by", refusal.shortfall],
                      ["Requested", refusal.requested],
                    ] as const
                  ).map(
                    ([label, value]) =>
                      value !== undefined && (
                        <React.Fragment key={label}>
                          <dt>{label}</dt>
                          <dd className="text-right font-semibold">{inrOf(value)}</dd>
                        </React.Fragment>
                      ),
                  )}
                </dl>
              </div>
            )}
            {paidTo && !accountIssue && <p className="text-xs text-[#6C6C6C]">Paid to {paidTo}</p>}
            <ModalButton type="submit" variant="primary" className="w-full" disabled={create.isPending || balance.isPending || organizer.isPending || !!blocked} title={blocked || undefined}>
              <HandCoins className="size-4" /> {create.isPending ? "Requesting…" : "Request Withdrawal"}
            </ModalButton>
          </form>
        </Panel>

        <Panel title="Your Withdrawals">
          <DataState query={list} empty={!rows.length} emptyLabel="No withdrawals yet">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead className="bg-zinc-50 text-[10px] uppercase tracking-[0.04em] text-[#6C6C6C]">
                  <tr>
                    <th className="px-5 py-2.5 text-left font-semibold">Request</th>
                    <th className="py-2.5 text-left font-semibold">Amount</th>
                    <th className="py-2.5 text-left font-semibold">Status</th>
                    <th className="py-2.5 text-left font-semibold">Requested</th>
                    <th className="w-12 pr-5" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((w) => (
                    <tr key={w.id} className="border-t border-zinc-100">
                      <td className="px-5 py-3 font-['Roboto_Mono',monospace] text-xs">{shortId(w.id)}</td>
                      <td className="font-semibold text-zinc-900">{w.amount}</td>
                      <td>
                        <Badge tone={w.tone}>{w.statusLabel}</Badge>
                        {w.reason && <div className="mt-0.5 text-[11px] text-[#BE123C]">{w.reason}</div>}
                      </td>
                      <td className="text-xs text-[#6C6C6C]">{w.requested}</td>
                      <td className="pr-5 text-right">
                        {w.status === "pending" && (
                          <button type="button" onClick={() => setRemoving(w)} aria-label={`Delete request ${shortId(w.id)}`} className="text-[#BA1A1A] hover:opacity-70 cursor-pointer">
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DataState>
        </Panel>
      </div>

      {confirming !== null && (
        <ConfirmActionModal title="Request this withdrawal?" subtitle="An admin reviews every request before any money moves." confirmLabel="Request Withdrawal" tone="amber" pending={create.isPending} onClose={() => setConfirming(null)} onConfirm={() => create.mutateAsync(confirming).catch(() => undefined)}>
          <div className="grid grid-cols-2 gap-2.5">
            <StatTile label="Amount" value={inr(confirming)} />
            <StatTile label="Paid to" value={paidTo || "Your payout account"} />
          </div>
        </ConfirmActionModal>
      )}
      {removing && <ConfirmActionModal title="Delete this request?" subtitle="You can request a withdrawal again later." confirmLabel="Delete Request" danger pending={remove.isPending} onClose={() => setRemoving(null)} onConfirm={() => remove.mutateAsync(removing.id)} />}
    </>
  );
}

export function PayoutsView() {
  const admin = usePortalRole() === "admin";
  const refresh = useMoneyRefresh();
  return (
    <div className={PAGE}>
      <Crumbs items={[{ label: "Platform" }, { label: "Finance", href: ORGANIZER_FINANCE }, { label: "Payouts" }]} />
      <section className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-zinc-900">Payouts</h1>
          <p className="mt-1 text-[13px] leading-5 text-[#6C6C6C]">{admin ? "Review organizer withdrawals and track each transfer." : "Withdraw your balance to your payout account."}</p>
        </div>
        <button type="button" onClick={() => void refresh()} className={OUTLINE}>
          <RefreshCcw className="size-4" /> Refresh
        </button>
      </section>
      {admin ? <AdminPayouts /> : <OrganizerPayouts />}
    </div>
  );
}

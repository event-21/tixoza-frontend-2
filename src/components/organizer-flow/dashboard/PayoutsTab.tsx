"use client";

// Screens 04 and 05: balance, payout method, payout history, and the empty state before any request.
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Landmark, Pencil, Plus, Wallet } from "lucide-react";
import { organizerProfileTab } from "@/lib/organizer";
import type { Withdrawal } from "@/lib/api/organizers";
import { minPayoutOf, payoutMethodOf, payoutRequestId, sortWithdrawals, useWithdrawals, withdrawalMethodLabel, WITHDRAWAL_FILTERS } from "@/lib/organizer-flow/dashboard";
import { Button, Card, CardHeader, EmptyState, ErrorState, Skeleton, StatusBadge } from "../ui/kit";
import { DataTable, Pagination, usePage, type Column } from "../ui/table";
import { Select } from "../ui/form";
import { formatDate, formatINR } from "../ui/format";
import { CreatePayoutModal } from "../modals/CreatePayoutModal";
import { useKyc } from "./useKyc";

const PAGE_SIZE = 8;

/** Why "Create Payout" is disabled, or null when it isn't. */
function blockedReason(kycComplete: boolean, available: number | null) {
  if (!kycComplete) return "Complete KYC and payout details to enable withdrawals.";
  if (available === null) return "Your balance couldn't be loaded.";
  if (available <= 0) return "You don't have a balance to withdraw yet.";
  return null;
}

function HistoryCard({ rows, loading, error, onRetry }: { rows: Withdrawal[]; loading: boolean; error: unknown; onRetry: () => void }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => rows.filter((w) => !status || w.status === status), [rows, status]);
  const view = usePage(filtered, PAGE_SIZE, page);

  const columns: Column<Withdrawal>[] = [
    { key: "id", header: "Request ID", className: "w-[200px]", cell: (w) => <span className="font-semibold text-brand-accent">{payoutRequestId(w.id)}</span> },
    { key: "amount", header: "Amount", className: "w-[220px]", cell: (w) => <span className="font-semibold">{formatINR(w.amount)}</span> },
    { key: "method", header: "Method", className: "w-[250px]", cell: (w) => <span className="text-body">{withdrawalMethodLabel(w) ?? "—"}</span> },
    { key: "requested", header: "Requested On", className: "w-[250px]", cell: (w) => <span className="text-body">{formatDate(w.requested_at)}</span> },
    {
      key: "status",
      header: "Status",
      cell: (w) => (
        <span title={w.failure_reason || w.rejection_reason || undefined}>
          <StatusBadge status={w.status} />
        </span>
      ),
    },
  ];

  return (
    <Card className="mt-7 p-6">
      <CardHeader
        title="Payout History"
        subtitle="All withdrawal requests and their status"
        action={
          <Select
            aria-label="Filter by status"
            placeholder="All Statuses"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={WITHDRAWAL_FILTERS}
            className="w-full sm:w-[180px]"
          />
        }
      />
      <div className="mt-5">
        <DataTable
          caption="Payout history"
          head="soft"
          columns={columns}
          rows={view.slice}
          rowKey={(w) => w.id}
          loading={loading}
          error={error}
          onRetry={onRetry}
          minWidth={820}
          empty={<p className="px-6 py-14 text-center text-sm text-body">No payouts with this status.</p>}
        />
      </div>
      <Pagination from={view.from} to={view.to} total={view.total} noun={view.total === 1 ? "payout" : "payouts"} page={view.current} pages={view.pages} onPage={setPage} />
    </Card>
  );
}

/** Tooltip on the disabled Create Payout button while the balance loads; never shown as page text. */
const LOADING = "Loading…";

export function PayoutsTab() {
  const kyc = useKyc();
  const withdrawals = useWithdrawals();
  const [creating, setCreating] = useState(false);
  const method = payoutMethodOf(kyc.profile.data);
  const available = kyc.balance.isSuccess ? (kyc.figures.withdrawable ?? kyc.figures.balance) : null;
  const blocked = kyc.loading || kyc.balance.isPending ? LOADING : blockedReason(kyc.state.complete, available);
  const rows = useMemo(() => sortWithdrawals(withdrawals.data), [withdrawals.data]);

  const openCreate = () => !blocked && setCreating(true);
  const createButton = (light: boolean) =>
    light ? (
      // White on the gradient balance card.
      <button
        type="button"
        onClick={openCreate}
        disabled={!!blocked}
        title={blocked ?? undefined}
        className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white px-5 text-sm font-semibold text-brand-accent transition-colors hover:bg-blush disabled:pointer-events-none disabled:opacity-60 cursor-pointer"
      >
        <Plus className="size-4" aria-hidden="true" />
        Create Payout
      </button>
    ) : (
      <Button onClick={openCreate} disabled={!!blocked} title={blocked ?? undefined} className="px-5">
        <Plus className="size-4" aria-hidden="true" />
        Create Payout
      </Button>
    );

  let body: React.ReactNode;
  if (withdrawals.isPending || kyc.loading) {
    body = (
      <>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,820fr)_minmax(0,400fr)]">
          <Skeleton className="h-[193px] rounded-2xl" />
          <Skeleton className="h-[193px] rounded-2xl" />
        </div>
        <HistoryCard rows={[]} loading error={null} onRetry={() => undefined} />
      </>
    );
  } else if (withdrawals.isError && !withdrawals.data) {
    body = (
      <Card>
        <ErrorState error={withdrawals.error} onRetry={() => void withdrawals.refetch()} />
      </Card>
    );
  } else if (!rows.length) {
    body = (
      <Card>
        <EmptyState
          icon={Wallet}
          title="No Payouts Yet"
          text={<span className="block max-w-[400px]">You haven&apos;t requested any payouts yet. Once you have a balance from your events, you can request a withdrawal here.</span>}
          className="py-[66px]"
          action={
            <>
              {createButton(false)}
              {blocked && blocked !== LOADING && <p className="mt-2 text-xs font-medium text-[#D97706]">{blocked}</p>}
            </>
          }
        />
      </Card>
    );
  } else {
    body = (
      <>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,820fr)_minmax(0,400fr)]">
          <section className="flex flex-col justify-center rounded-2xl bg-[linear-gradient(90deg,#421824_0%,#C73F50_100%)] px-6 py-[30px] text-white">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <Wallet className="size-[18px]" aria-hidden="true" />
              Available Balance
            </h2>
            {kyc.balance.isPending ? (
              <span className="mt-2 block h-[44px] w-40 animate-pulse rounded-lg bg-white/20" aria-label="Loading balance" />
            ) : (
              <p className="mt-2 text-[36px] font-bold leading-[44px]">{kyc.balance.isError ? "—" : formatINR(kyc.figures.withdrawable ?? kyc.figures.balance)}</p>
            )}
            <div className="mt-[18px] flex flex-wrap items-center gap-3">
              {createButton(true)}
              {blocked && blocked !== LOADING && <span className="text-xs text-white/80">{blocked}</span>}
            </div>
          </section>

          <Card className="p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
                <Landmark className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] text-body">Payout Method</div>
                <div className="truncate text-base font-bold text-ink">{method ? method.label : "No payout account added"}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {kyc.profile.data?.is_verified === true && <StatusBadge label="KYC Verified" tone="green" />}
              {method && kyc.profile.data?.payout_status === "verified" && <StatusBadge label={method.kind === "upi" ? "UPI Linked" : "Bank Linked"} tone="green" />}
            </div>
            <Link href={organizerProfileTab("organizer")} className="mt-4 inline-flex items-center gap-2 px-2 text-[13px] font-semibold text-brand-accent hover:underline">
              <Pencil className="size-3.5" aria-hidden="true" />
              {method ? "Edit payout details" : "Add payout details"}
            </Link>
          </Card>
        </div>
        <HistoryCard rows={rows} loading={false} error={withdrawals.error} onRetry={() => void withdrawals.refetch()} />
      </>
    );
  }

  return (
    <>
      {body}
      {creating && <CreatePayoutModal balance={available} minPayout={minPayoutOf(kyc.balance.data)} method={method} onClose={() => setCreating(false)} />}
    </>
  );
}

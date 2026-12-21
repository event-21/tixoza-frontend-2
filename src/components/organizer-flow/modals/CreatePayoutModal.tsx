"use client";

// Modal 22, Create Payout Request. The minimum comes from the balance (`min_payout`, ₹500 until it loads); a 400 refusal
// (`min_required`) is shown as-is and wins over the client check.
import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Landmark, Wallet } from "lucide-react";
import { organizerProfileTab } from "@/lib/organizer";
import { apiFieldErrors } from "@/lib/api/client";
import { validate, withdrawalSchema } from "@/lib/validation";
import { MIN_PAYOUT, refusalOf, useCreateWithdrawal, type PayoutMethod } from "@/lib/organizer-flow/dashboard";
import { parseMoney } from "@/lib/portal/moneyAdapters";
import { Button, buttonClass } from "../ui/kit";
import { ConfirmDialog, Modal } from "../ui/modal";
import { Field, PrefixInput } from "../ui/form";
import { formatINR } from "../ui/format";

export function CreatePayoutModal({ balance, minPayout = MIN_PAYOUT, method, onClose }: { balance: number | null; minPayout?: number; method: PayoutMethod | null; onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const create = useCreateWithdrawal();

  const check = (): number | null => {
    const parsed = validate(withdrawalSchema, { amount: amount.trim() });
    if (!parsed.ok) {
      setError(amount.trim() ? (parsed.errors.amount ?? "Enter a valid amount") : "Enter an amount to withdraw");
      return null;
    }
    const value = parsed.data.amount;
    const problem =
      value < minPayout ? `The minimum payout is ${formatINR(minPayout, { whole: true })}` : balance !== null && value > balance ? `You can withdraw up to ${formatINR(balance)}` : null;
    setError(problem);
    return problem ? null : value;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (create.isPending) return;
    setServerError(null);
    const value = check();
    if (value !== null) setConfirming(value);
  };

  const send = async () => {
    if (confirming === null || create.isPending) return;
    try {
      await create.mutateAsync(confirming);
      toast.success("Payout request submitted");
      setConfirming(null);
      onClose();
    } catch (err) {
      setConfirming(null);
      const refusal = refusalOf(err);
      const fields = apiFieldErrors(err);
      if (fields.amount) setError(fields.amount);
      const min = parseMoney(refusal?.min_required);
      const available = parseMoney(refusal?.balance);
      const extra = [min !== null && `Minimum payout ${formatINR(min)}`, available !== null && `Available ${formatINR(available)}`].filter(Boolean).join(" · ");
      setServerError([refusal?.detail ?? (err instanceof Error ? err.message : "The request couldn't be sent."), extra].filter(Boolean).join(" "));
    }
  };

  return (
    <>
      <Modal
        title="Create Payout Request"
        subtitle="Withdraw your available balance"
        icon={Wallet}
        tone="pink"
        width={500}
        onClose={onClose}
        busy={create.isPending}
        footer={
          <>
            <Button variant="neutral" onClick={onClose} disabled={create.isPending}>
              Cancel
            </Button>
            <button type="submit" form="create-payout-form" disabled={create.isPending || !method} className={buttonClass("solid")}>
              Submit Request
            </button>
          </>
        }
      >
        <form id="create-payout-form" onSubmit={submit} noValidate className="space-y-[18px]">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] px-4 py-[14px] text-white">
            <span className="text-sm font-medium">Available Balance</span>
            <span className="text-[22px] font-bold leading-7">{formatINR(balance)}</span>
          </div>

          <Field label="Withdrawal Amount" required htmlFor="payout-amount" error={error ?? undefined} hint={`Minimum ${formatINR(minPayout, { whole: true })} · Max ${formatINR(balance)}`}>
            <PrefixInput
              id="payout-amount"
              prefix="₹"
              inputMode="decimal"
              autoComplete="off"
              placeholder="Enter amount (e.g. 1500.50)"
              value={amount}
              invalid={!!error}
              onChange={(e) => {
                setAmount(e.target.value.replace(/[^\d.]/g, ""));
                if (error) setError(null);
              }}
            />
          </Field>

          <div className="flex items-center gap-3 rounded-xl border border-line bg-hex-fdf9f9 px-4 py-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
              <Landmark className="size-[18px]" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-body">Payout to</div>
              <div className="truncate text-[15px] font-bold text-ink">{method ? method.label : "No payout account added"}</div>
            </div>
            <Link href={organizerProfileTab("organizer")} className="shrink-0 text-sm font-semibold text-brand-accent hover:underline">
              {method ? "Change" : "Add"}
            </Link>
          </div>

          {serverError && (
            <p role="alert" className="rounded-lg bg-hex-fef2f2 px-3.5 py-2.5 text-[13px] font-medium text-destructive">
              {serverError}
            </p>
          )}
        </form>
      </Modal>

      {confirming !== null && (
        <ConfirmDialog
          title={`Request ${formatINR(confirming)}?`}
          icon={Wallet}
          tone="pink"
          confirmLabel="Submit Request"
          confirmVariant="primary"
          busy={create.isPending}
          onConfirm={() => void send()}
          onClose={() => setConfirming(null)}
        >
          <p>
            {formatINR(confirming)} will be sent to {method?.label ?? "your payout account"} once an admin approves the request. You can track it in Payout History.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

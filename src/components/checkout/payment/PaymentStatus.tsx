"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, CircleSlash, Hourglass, Loader2, RotateCcw, Timer, XCircle } from "lucide-react";
import { formatCountdown } from "./useCountdown";

const PROCESS_STEPS = ["Starting a secure payment", "Waiting for the payment window", "Confirming your seats"];

const primaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[linear-gradient(97deg,#6b0f2a_0%,var(--color-brand-accent)_100%)] px-6 text-sm font-semibold text-white shadow-md transition hover:opacity-95 active:scale-[0.98] cursor-pointer";
const secondaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-brand-accent bg-surface px-6 text-sm font-semibold text-brand-accent transition hover:bg-rose-50 active:scale-[0.98] cursor-pointer";

function StatusShell({
  tone,
  icon,
  title,
  children,
}: {
  tone: "brand" | "success" | "danger" | "warning";
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  const ring = {
    brand: "bg-rose-50 text-brand-accent",
    success: "bg-emerald-50 text-emerald-600",
    danger: "bg-red-50 text-red-600",
    warning: "bg-amber-50 text-amber-600",
  }[tone];
  return (
    <section
      aria-live="polite"
      className="flex flex-col items-center rounded-xl border border-slate-200 bg-surface px-5 py-10 sm:px-10 sm:py-14 text-center"
    >
      <span className={`grid size-16 place-items-center rounded-full ${ring}`}>{icon}</span>
      <h2 className="mt-5 text-xl font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

export function ProcessingPanel({ methodLabel, step }: { methodLabel: string; step: number }) {
  return (
    <StatusShell tone="brand" icon={<Loader2 className="size-8 animate-spin" />} title="Processing your payment">
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        Paying via <span className="font-semibold text-slate-700">{methodLabel}</span>. Please don&apos;t close this page.
      </p>
      <ol className="mt-7 w-full max-w-xs space-y-3 text-left">
        {PROCESS_STEPS.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={s} className="flex items-center gap-3 text-sm">
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                  done ? "bg-emerald-500 text-white" : active ? "bg-brand-accent dark:bg-[#c73f50] text-white" : "bg-slate-100 text-slate-400"
                }`}
              >
                {done ? <CheckCircle2 className="size-4" /> : active ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
              </span>
              <span className={done || active ? "text-slate-800" : "text-slate-400"}>{s}</span>
            </li>
          );
        })}
      </ol>
    </StatusShell>
  );
}

export function FailedPanel({
  message,
  reference,
  onRetry,
  onChangeMethod,
}: {
  message?: string;
  reference?: string;
  onRetry: () => void;
  onChangeMethod: () => void;
}) {
  return (
    <StatusShell tone="danger" icon={<XCircle className="size-9" />} title="Payment Failed">
      <p className="mt-2 max-w-md text-sm text-slate-500">
        {message || "The payment didn't go through."} If money left your account, your bank reverses a failed payment
        automatically.
      </p>
      {reference && <p className="mt-3 text-[11px] text-slate-400">Reference: {reference}</p>}
      <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" onClick={onRetry} className={primaryBtn}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Retry Payment
        </button>
        <button type="button" onClick={onChangeMethod} className={secondaryBtn}>
          Choose Another Method
        </button>
      </div>
    </StatusShell>
  );
}

export function CancelledPanel({ eventId, secondsLeft, onResume, onLeave }: { eventId: string; secondsLeft: number | null; onResume: () => void; onLeave?: () => void }) {
  return (
    <StatusShell tone="warning" icon={<CircleSlash className="size-9" />} title="Payment Cancelled">
      <p className="mt-2 max-w-md text-sm text-slate-500">
        You closed the payment window before it finished. If you didn&apos;t complete a payment, nothing was charged.
      </p>
      {secondsLeft !== null && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs text-amber-800">
          <Timer className="size-3.5" aria-hidden="true" />
          Seats held for <span className="font-semibold tabular-nums">{formatCountdown(secondsLeft)}</span>
        </p>
      )}
      <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" onClick={onResume} className={primaryBtn}>
          Resume Payment
        </button>
        <Link href={eventId ? `/events/${eventId}` : "/events"} onClick={onLeave} className={secondaryBtn}>
          Back to Event
        </Link>
      </div>
    </StatusShell>
  );
}

/** The gateway said yes but the backend hasn't confirmed yet: not a failure, and not a success either. */
export function StillConfirmingPanel({ onCheckAgain }: { onCheckAgain: () => void }) {
  return (
    <StatusShell tone="warning" icon={<Hourglass className="size-8" />} title="Still confirming your payment">
      <p className="mt-2 max-w-md text-sm text-slate-500">
        This is taking longer than usual. Please don&apos;t pay again. Your tickets will appear in My Tickets and reach your
        email as soon as the payment is confirmed.
      </p>
      <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" onClick={onCheckAgain} className={primaryBtn}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Check Again
        </button>
        <Link href="/tickets" className={secondaryBtn}>
          Go to My Tickets
        </Link>
      </div>
    </StatusShell>
  );
}

"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/portal/modals/EventModals";
import { Field, TextInput } from "@/components/portal/ui/Modal";
import type { AdminEventUpdate } from "@/lib/api/admin";
import { rupees, type EventDetailData } from "@/lib/portal/eventsAdapters";
import { toastError, useAdminEventPatch } from "@/lib/portal/eventsQueries";

const OUTLINE_INPUT = "w-full";

/** Fee and placement fields of `admins/events/{id}/update/`. Only changed fields are sent. */
export function AdminFeePanel({ event, className = "" }: { event: EventDetailData; className?: string }) {
  const initialFees = () => Object.fromEntries(event.tickets.map((t) => [t.id, t.platformFee]));
  const [fee, setFee] = useState(event.convenienceFee);
  const [weight, setWeight] = useState(event.featuredWeight === null ? "" : String(event.featuredWeight));
  const [refundable, setRefundable] = useState(event.isRefundable);
  const [ticketFees, setTicketFees] = useState<Record<string, string>>(initialFees);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pendingPatch, setPendingPatch] = useState<AdminEventUpdate | null>(null);
  const patch = useAdminEventPatch();

  const review = () => {
    const next: Record<string, string> = {};
    const out: AdminEventUpdate = {};
    if (fee !== event.convenienceFee) {
      if (/^\d+(\.\d{1,2})?$/.test(fee.trim())) out.convenience_fee = { amount: fee.trim() };
      else next.fee = "Enter a fee like 2.00";
    }
    if (weight !== (event.featuredWeight === null ? "" : String(event.featuredWeight))) {
      if (/^\d+$/.test(weight.trim())) out.featured_weight = Number(weight);
      else next.weight = "Enter a whole number, 0 or more";
    }
    if (refundable !== event.isRefundable && refundable !== null) out.is_refundable = refundable;
    const changed = event.tickets.filter((t) => (ticketFees[t.id] ?? "") !== t.platformFee);
    for (const t of changed) {
      const value = Number(ticketFees[t.id]);
      if (!ticketFees[t.id]?.trim() || !Number.isFinite(value) || value < 0 || value > 100) next[t.id] = "Enter 0 to 100";
    }
    if (changed.length) out.ticket_types = changed.map((t) => ({ id: t.id, platform_fee_percentage: { percentage: ticketFees[t.id]!.trim(), currency: event.currency } }));
    setErrors(next);
    if (Object.keys(next).length) return;
    if (!Object.keys(out).length) return void toast("No changes to save");
    setPendingPatch(out);
  };

  const confirm = () =>
    patch.mutate(
      { id: event.id, patch: pendingPatch! },
      {
        onSuccess: () => {
          toast.success("Event settings saved");
          setPendingPatch(null);
        },
        onError: (err) => {
          toastError(err);
          setPendingPatch(null);
        },
      },
    );

  const error = (key: string) =>
    errors[key] && (
      <span role="alert" className="mt-1 block text-[11px] font-medium text-hex-ba1a1a">
        {errors[key]}
      </span>
    );

  return (
    <section className={`rounded-xl bg-surface p-6 shadow-[0_1px_4px_rgba(19,27,46,0.05)] ${className}`} aria-label="Fees and placement">
      <h2 className="text-base font-semibold leading-6 text-foreground">Fees &amp; Placement</h2>
      <p className="text-[13px] leading-5 text-body">Platform charges and marketplace placement for this event.</p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Convenience fee (₹ per paid ticket)">
          <TextInput className={OUTLINE_INPUT} inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} />
          {error("fee")}
        </Field>
        <Field label="Featured weight" hint="Higher shows first in the featured slider. 0 removes it.">
          <TextInput className={OUTLINE_INPUT} type="number" min={0} value={weight} onChange={(e) => setWeight(e.target.value)} />
          {error("weight")}
        </Field>
        <label className="flex items-center gap-2 text-[13px] text-zinc-800 sm:mt-7 cursor-pointer">
          <input type="checkbox" checked={!!refundable} onChange={(e) => setRefundable(e.target.checked)} className="size-4 accent-brand-accent" />
          Refundable tickets
        </label>
      </div>
      {event.tickets.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {event.tickets.map((t) => (
            <Field key={t.id} label={`${t.name} platform fee (%), ${rupees(t.price)}`}>
              <TextInput className={OUTLINE_INPUT} inputMode="decimal" value={ticketFees[t.id] ?? ""} onChange={(e) => setTicketFees((f) => ({ ...f, [t.id]: e.target.value }))} />
              {error(t.id)}
            </Field>
          ))}
        </div>
      )}
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={review} className="flex h-9 items-center rounded-md bg-brand-accent dark:bg-[#c73f50] px-4 text-xs font-semibold text-white hover:bg-hex-b23546 cursor-pointer">
          Save Settings
        </button>
      </div>

      {pendingPatch && (
        <ConfirmModal title="Save these changes?" subtitle={event.name} confirmLabel="Save Settings" tone="amber" pending={patch.isPending} onConfirm={confirm} onClose={() => setPendingPatch(null)}>
          <p className="text-[13px] leading-5 text-zinc-800">Fee changes affect what buyers pay and what the organizer receives.</p>
        </ConfirmModal>
      )}
    </section>
  );
}

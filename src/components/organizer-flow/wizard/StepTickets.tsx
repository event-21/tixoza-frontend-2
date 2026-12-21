"use client";

import React from "react";
import { ChevronDown, Plus, Ticket, Trash2 } from "lucide-react";
import { emptyTier, istNow, tierPath, type TierDraft } from "@/lib/organizer-flow/wizard";
import { cx, IconButton } from "../ui/kit";
import { Field, Input, PrefixInput } from "../ui/form";
import { DateTimePicker } from "./DateTimePicker";
import { Checkbox, type StepProps } from "./parts";

export function StepTickets({
  form,
  update,
  errors,
  collapsed,
  onToggle,
  onRemove,
}: StepProps & { collapsed: Set<string>; onToggle: (key: string) => void; onRemove: (tier: TierDraft) => void }) {
  // Sales window: from now until the event ends. Days outside it are disabled in the pickers.
  const now = istNow();
  const eventEndDate = form.endDate || form.startDate || undefined;
  const eventEndTime = form.endDate ? form.endTime : form.startTime || undefined;
  const setTier = (key: string, patch: Partial<TierDraft>) => update({ tiers: form.tiers.map((t) => (t.key === key ? { ...t, ...patch } : t)) });

  return (
    <div className="space-y-[23px]">
      {form.tiers.map((t, i) => {
        const err = (field: keyof TierDraft) => errors[tierPath(t.key, field)];
        const id = (field: string) => `wz-${t.key}-${field}`;
        const open = !collapsed.has(t.key);
        const hasError = Object.keys(errors).some((k) => k.startsWith(`tiers.${t.key}.`));
        return (
          <section key={t.key} className={cx("rounded-xl border bg-surface px-4 pb-5 pt-5 sm:px-5", hasError && !open ? "border-destructive" : "border-line")} aria-labelledby={id("title")}>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => onToggle(t.key)} aria-expanded={open} aria-controls={id("body")} className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-brand-accent">
                  <Ticket className="size-4" aria-hidden="true" />
                </span>
                <h3 id={id("title")} className="min-w-0 truncate text-[15px] font-semibold text-ink">
                  Ticket Type {i + 1}
                  {t.name.trim() && <> · {t.name.trim()}</>}
                </h3>
                <ChevronDown className={cx("size-4 shrink-0 text-hint transition-transform", open && "rotate-180")} aria-hidden="true" />
              </button>
              <IconButton label={`Delete ticket type ${i + 1}`} tone="red" onClick={() => onRemove(t)}>
                <Trash2 className="size-4" />
              </IconButton>
            </div>

            {open && (
              <div id={id("body")} className="mt-4 space-y-[18px]">
                <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 sm:grid-cols-3 sm:gap-x-[17px] sm:gap-y-[18px]">
                  <Field label="Ticket Name" required htmlFor={id("name")} error={err("name")} className="col-span-2 sm:col-span-1">
                    <Input id={id("name")} value={t.name} maxLength={120} invalid={!!err("name")} onChange={(e) => setTier(t.key, { name: e.target.value })} placeholder="e.g. Early Bird" />
                  </Field>
                  <Field label="Price (₹)" required htmlFor={id("price")} error={err("price")}>
                    <PrefixInput
                      id={id("price")}
                      prefix="₹"
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="0.01"
                      value={t.price}
                      invalid={!!err("price")}
                      onChange={(e) => setTier(t.key, { price: e.target.value })}
                      placeholder="e.g. 499"
                    />
                  </Field>
                  <Field label="Quantity" required info="How many tickets of this type you will sell. Together, all ticket types can't go above the event capacity." htmlFor={id("quantity")} error={err("quantity")}>
                    <Input
                      id={id("quantity")}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={t.quantity}
                      invalid={!!err("quantity")}
                      onChange={(e) => setTier(t.key, { quantity: e.target.value })}
                      placeholder="e.g. 50"
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 gap-x-[17px] gap-y-3.5 sm:grid-cols-2 sm:gap-y-[18px]">
                  <Field
                    label="Sales Start Date & Time"
                    htmlFor={id("ss")}
                    error={err("salesStartDate") ?? err("salesStartTime")}
                    hint="Tickets go on sale from this time (IST)"
                  >
                    <DateTimePicker
                      id={id("ss")}
                      mode="datetime"
                      date={t.salesStartDate}
                      time={t.salesStartTime}
                      minDate={now.date}
                      minTime={now.time}
                      maxDate={eventEndDate}
                      maxTime={eventEndTime}
                      defaultTime={now.time}
                      invalid={!!(err("salesStartDate") || err("salesStartTime"))}
                      placeholder="Select date & time"
                      onChange={({ date, time }) => setTier(t.key, { salesStartDate: date, salesStartTime: time })}
                      onClear={() => setTier(t.key, { salesStartDate: "", salesStartTime: "" })}
                    />
                  </Field>
                  <Field
                    label="Sales End Date & Time"
                    htmlFor={id("se")}
                    error={err("salesEndDate") ?? err("salesEndTime")}
                    hint="Ticket sales close at this time (IST)"
                  >
                    <DateTimePicker
                      id={id("se")}
                      mode="datetime"
                      align="end"
                      date={t.salesEndDate}
                      time={t.salesEndTime}
                      minDate={t.salesStartDate || now.date}
                      minTime={t.salesStartDate ? t.salesStartTime : now.time}
                      maxDate={eventEndDate}
                      maxTime={eventEndTime}
                      defaultTime={eventEndTime}
                      invalid={!!(err("salesEndDate") || err("salesEndTime"))}
                      placeholder="Select date & time"
                      onChange={({ date, time }) => setTier(t.key, { salesEndDate: date, salesEndTime: time })}
                      onClear={() => setTier(t.key, { salesEndDate: "", salesEndTime: "" })}
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                  <Field label="Max per Order" htmlFor={id("max")} error={err("maxPerOrder")} className="w-full sm:w-[200px]">
                    <Input
                      id={id("max")}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={100}
                      step={1}
                      value={t.maxPerOrder}
                      invalid={!!err("maxPerOrder")}
                      onChange={(e) => setTier(t.key, { maxPerOrder: e.target.value })}
                      placeholder="e.g. 5"
                    />
                  </Field>
                  <div className={cx("flex h-11 items-center", err("maxPerOrder") && "sm:mb-[22px]")}>
                    <Checkbox checked={t.active} onChange={(active) => setTier(t.key, { active })} label="Active" />
                  </div>
                </div>
              </div>
            )}
          </section>
        );
      })}

      {errors.tiers && (
        <p role="alert" className="rounded-lg bg-hex-fef2f2 px-3.5 py-2.5 text-[13px] font-medium text-destructive">
          {errors.tiers}
        </p>
      )}

      <button
        type="button"
        onClick={() => update({ tiers: [...form.tiers, emptyTier()] })}
        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-accent bg-page text-sm font-semibold text-brand-accent transition-colors hover:bg-page cursor-pointer"
      >
        <Plus className="size-4" aria-hidden="true" />
        Add Ticket Type
      </button>
    </div>
  );
}

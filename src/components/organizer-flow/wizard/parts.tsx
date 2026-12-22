"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button, cx } from "../ui/kit";
import { useStickyBottom } from "@/lib/useStickyBottom";
import { STEPS, type Errors, type WizardForm } from "@/lib/organizer-flow/wizard";

export interface StepProps {
  form: WizardForm;
  update: (patch: Partial<WizardForm>) => void;
  errors: Errors;
}

const stateOf = (i: number, step: number) => (i < step ? "done" : i === step ? "active" : "upcoming");

/**
 * Phones: five small numbered circles joined by a line (the current step's name is in the header).
 * Larger screens: five step cards: done = green check + green underline, active = pink fill + maroon border + gradient number.
 */
export function Stepper({ step, onSelect }: { step: number; onSelect: (index: number) => void }) {
  return (
    <>
      <ol aria-label="Steps" className="flex items-center sm:hidden">
        {STEPS.map((name, i) => {
          const state = stateOf(i, step);
          return (
            <li key={name} className="flex flex-1 items-center last:flex-none">
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={state === "active" ? "step" : undefined}
                aria-label={`Step ${i + 1}: ${name}${state === "done" ? " (completed)" : state === "active" ? " (current step)" : ""}`}
                className={cx(
                  "grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
                  state === "done" && "bg-hex-059669 text-white",
                  state === "active" && "bg-[linear-gradient(135deg,var(--color-brand-accent)_0%,#421824_100%)] text-white ring-4 ring-hex-fbe3ea",
                  state === "upcoming" && "border-[1.5px] border-line-neutral bg-surface text-hint",
                )}
              >
                {state === "done" ? <Check className="size-4" strokeWidth={2.6} aria-hidden="true" /> : i + 1}
              </button>
              {i < STEPS.length - 1 && <span className={cx("mx-1.5 h-0.5 flex-1 rounded-full", i < step ? "bg-hex-059669" : "bg-line-neutral")} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <ol className="hidden gap-[13px] sm:grid sm:grid-cols-5">
      {STEPS.map((name, i) => {
        const state = stateOf(i, step);
        return (
          <li key={name} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={state === "active" ? "step" : undefined}
              className={cx(
                "relative flex h-[68px] w-full items-center gap-3 overflow-hidden rounded-xl border px-4 text-left shadow-[0_4px_14px_rgba(66,24,36,0.05)] transition-colors cursor-pointer",
                state === "active" ? "border-brand-accent bg-hex-fff7f9" : "border-line bg-surface hover:bg-hex-fffcfc",
              )}
            >
              <span
                className={cx(
                  "grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-semibold",
                  state === "done" && "bg-hex-059669 text-white",
                  state === "active" && "bg-[linear-gradient(135deg,var(--color-brand-accent)_0%,#421824_100%)] text-white",
                  state === "upcoming" && "border-[1.5px] border-line-neutral bg-surface text-hint",
                )}
              >
                {state === "done" ? <Check className="size-[18px]" strokeWidth={2.6} aria-hidden="true" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cx("block text-[11px] font-semibold uppercase leading-4 tracking-[0.06em]", state === "done" ? "text-hex-059669" : state === "active" ? "text-brand-accent" : "text-hint")}>
                  Step {i + 1}
                </span>
                <span className={cx("block truncate text-[15px] font-semibold leading-5", state === "upcoming" ? "text-hex-71717a" : "text-ink")}>{name}</span>
              </span>
              {state !== "upcoming" && <span className={cx("absolute inset-x-0 bottom-0 h-[3px]", state === "done" ? "bg-hex-059669" : "bg-brand-accent dark:bg-[#c73f50]")} aria-hidden="true" />}
              <span className="sr-only">{state === "done" ? "(completed)" : state === "active" ? "(current step)" : ""}</span>
            </button>
          </li>
        );
      })}
      </ol>
    </>
  );
}

/** Card footer that sticks to the bottom of the viewport while the step is taller than the screen. */
export function BottomBar({
  step,
  last,
  editing,
  busy,
  savedNote,
  onPrevious,
  onNext,
}: {
  step: number;
  last: boolean;
  editing: boolean;
  busy: boolean;
  savedNote: string;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const checkIcon = step >= 3;
  // The mobile tab bar is hidden on the wizard, so this bar owns the bottom edge; on iPhone it is also lifted above the keyboard.
  const keepAboveKeyboard = useStickyBottom<HTMLDivElement>({ keepPadding: true });
  return (
    <div
      ref={keepAboveKeyboard}
      className="sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-b-2xl border-t border-line bg-surface px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-[33px] sm:py-5"
    >
      <Button variant="neutral" onClick={onPrevious} disabled={step === 0 || busy} className="px-[18px] text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Previous
      </Button>
      <div className="flex min-w-0 items-center gap-3">
        {savedNote && (
          <span className="hidden truncate text-xs text-hint sm:inline" aria-live="polite">
            {savedNote}
          </span>
        )}
        <Button onClick={onNext} loading={busy} className="px-[18px]">
          {checkIcon && !busy && <Check className="size-4" aria-hidden="true" />}
          {last ? (editing ? "Save Changes" : "Create Event") : "Next"}
          {!checkIcon && <ArrowRight className="size-4" aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}

/** Section heading inside a step ("Event Thumbnail", "Gallery Photos", "Event Preview"). */
export function SectionHeading({ title, text, className }: { title: string; text?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-[15px] font-semibold leading-5 text-ink">{title}</h3>
      {text && <p className="mt-1 text-[13px] leading-5 text-body">{text}</p>}
    </div>
  );
}

/** The design's maroon checkbox ("Active"). */
export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2.5 text-sm font-medium text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        className={cx(
          "grid size-[18px] place-items-center rounded-[4px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-accent/40",
          checked ? "border-transparent bg-[linear-gradient(135deg,var(--color-brand-accent)_0%,#421824_100%)] text-white" : "border-hex-d4d4d8 bg-surface text-transparent",
        )}
        aria-hidden="true"
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
      {label}
    </label>
  );
}

"use client";

import React, { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button, cx } from "../ui/kit";
import { useStickyBottom } from "@/lib/useStickyBottom";
import { useTyping } from "@/lib/useTyping";
import { STEPS, type Errors, type WizardForm } from "@/lib/organizer-flow/wizard";

export interface StepProps {
  form: WizardForm;
  update: (patch: Partial<WizardForm>) => void;
  errors: Errors;
}

/** Five step cards: done = green check + green underline, active = pink fill + maroon border + gradient number. */
export function Stepper({ step, onSelect }: { step: number; onSelect: (index: number) => void }) {
  // On phones the cards scroll sideways; bring the current one to the middle so step 5 doesn't sit off-screen while
  // the row still shows step 2. Only the row scrolls, never the page.
  const row = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = row.current;
    const card = list?.children[step] as HTMLElement | undefined;
    if (!list || !card || list.scrollWidth <= list.clientWidth) return;
    // Measured on screen: offsetLeft would be relative to whichever ancestor is positioned, not this row.
    const left = card.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
    list.scrollTo({ left: left - (list.clientWidth - card.offsetWidth) / 2, behavior: "smooth" });
  }, [step]);

  return (
    <ol ref={row} className="-mx-4 flex gap-[13px] overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0">
      {STEPS.map((name, i) => {
        const state = i < step ? "done" : i === step ? "active" : "upcoming";
        return (
          <li key={name} className="min-w-[180px] sm:min-w-0">
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={state === "active" ? "step" : undefined}
              className={cx(
                "relative flex h-[68px] w-full items-center gap-3 overflow-hidden rounded-xl border px-4 text-left shadow-[0_4px_14px_rgba(66,24,36,0.05)] transition-colors cursor-pointer",
                state === "active" ? "border-brand-accent bg-[#FFF7F9]" : "border-line bg-white hover:bg-[#FFFCFC]",
              )}
            >
              <span
                className={cx(
                  "grid size-9 shrink-0 place-items-center rounded-full text-[15px] font-semibold",
                  state === "done" && "bg-[#059669] text-white",
                  state === "active" && "bg-[linear-gradient(135deg,#C73F50_0%,#421824_100%)] text-white",
                  state === "upcoming" && "border-[1.5px] border-[#E4E4E7] bg-white text-hint",
                )}
              >
                {state === "done" ? <Check className="size-[18px]" strokeWidth={2.6} aria-hidden="true" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cx("block text-[11px] font-semibold uppercase leading-4 tracking-[0.06em]", state === "done" ? "text-[#059669]" : state === "active" ? "text-brand-accent" : "text-hint")}>
                  Step {i + 1}
                </span>
                <span className={cx("block truncate text-[15px] font-semibold leading-5", state === "upcoming" ? "text-[#71717A]" : "text-ink")}>{name}</span>
              </span>
              {state !== "upcoming" && <span className={cx("absolute inset-x-0 bottom-0 h-[3px]", state === "done" ? "bg-[#059669]" : "bg-brand-accent")} aria-hidden="true" />}
              <span className="sr-only">{state === "done" ? "(completed)" : state === "active" ? "(current step)" : ""}</span>
            </button>
          </li>
        );
      })}
    </ol>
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
  // Sits above the mobile tab bar, which hides while typing; on iPhone it is also lifted above the keyboard.
  const typing = useTyping();
  const keepAboveKeyboard = useStickyBottom<HTMLDivElement>({ keepPadding: true });
  return (
    <div
      ref={keepAboveKeyboard}
      className={`sticky ${typing ? "bottom-0" : "bottom-[calc(61px+max(10px,env(safe-area-inset-bottom)))]"} z-10 flex lg:bottom-0 items-center justify-between gap-3 rounded-b-2xl border-t border-line bg-white px-4 py-5 sm:px-[33px]`}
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
          checked ? "border-transparent bg-[linear-gradient(135deg,#C73F50_0%,#421824_100%)] text-white" : "border-[#D4D4D8] bg-white text-transparent",
        )}
        aria-hidden="true"
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
      {label}
    </label>
  );
}

import React from "react";
import { CheckCircle2 } from "lucide-react";

const STEPS = ["Tickets", "Details", "Payment"] as const;

interface CheckoutStepsProps {
  /** 0-based index of the active step */
  current: number;
  /** The order code; there is none until the booking is made */
  bookingId?: string;
}

export function CheckoutSteps({ current, bookingId }: CheckoutStepsProps) {
  return (
    <div className="mt-3 sm:mt-5 border-y border-slate-200 bg-surface">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] flex min-h-[45px] flex-wrap items-center justify-between gap-x-6 gap-y-1 py-2">
        <ol className="flex items-center gap-2.5 text-[13px]" aria-label="Checkout progress">
          {STEPS.map((step, i) => {
            const done = i < current;
            const active = i === current;
            return (
              <React.Fragment key={step}>
                {i > 0 && (
                  // Green once the step before it is finished, so the path walked so far reads as one line.
                  <li aria-hidden="true" className={i <= current ? "text-emerald-400" : "text-slate-300"}>
                    /
                  </li>
                )}
                <li
                  aria-current={active ? "step" : undefined}
                  className={`flex items-center gap-1.5 ${
                    active ? "font-semibold text-brand-accent" : done ? "font-medium text-emerald-700" : "text-slate-400"
                  }`}
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="size-4 text-emerald-600" aria-label="Completed" />
                      <span>
                        {i + 1}. {step}
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        className={`grid size-5 place-items-center rounded-full text-[10px] font-semibold ${
                          active ? "bg-brand-accent dark:bg-[#c73f50] text-white" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {i + 1}
                      </span>
                      {step}
                      {active && <span className="size-1.5 rounded-full bg-brand-accent dark:bg-[#c73f50]" aria-hidden="true" />}
                    </>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ol>
        {bookingId && (
          <p className="text-xs text-slate-700">
            <span className="hidden sm:inline">Booking ID: </span>
            <span className="sm:hidden">ID: </span>
            <span className="font-semibold text-brand-accent">{bookingId}</span>
          </p>
        )}
      </div>
    </div>
  );
}

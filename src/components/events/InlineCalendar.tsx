"use client";

import React, { useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

interface InlineCalendarProps {
  /** yyyy-mm-dd, or "" when nothing is picked */
  value: string;
  onSelect: (isoDate: string) => void;
  onClear: () => void;
}

/** Brand-styled month calendar. Past days are disabled since only upcoming events are listed. */
export function InlineCalendar({ value, onSelect, onClear }: InlineCalendarProps) {
  const today = startOfDay(new Date());
  const selected = value ? parseISO(value) : null;
  const [month, setMonth] = useState(() => startOfMonth(selected ?? today));

  const gridStart = startOfWeek(month);
  const gridEnd = endOfWeek(endOfMonth(month));
  const days: Date[] = [];
  for (let d = gridStart; !isBefore(gridEnd, d); d = addDays(d, 1)) days.push(d);

  const canGoBack = isBefore(startOfMonth(today), month);
  const navBtn =
    "grid size-7 place-items-center rounded-full text-slate-600 transition hover:bg-rose-50 hover:text-brand-accent disabled:pointer-events-none disabled:opacity-30 cursor-pointer";

  return (
    <div className="rounded-xl border border-slate-200 bg-surface p-3 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.25)]">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setMonth((m) => addMonths(m, -1))} disabled={!canGoBack} aria-label="Previous month" className={navBtn}>
          <ChevronLeft className="size-4" />
        </button>
        <p className="text-[13px] font-semibold text-slate-900" aria-live="polite">
          {format(month, "MMMM yyyy")}
        </p>
        <button type="button" onClick={() => setMonth((m) => addMonths(m, 1))} aria-label="Next month" className={navBtn}>
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="mt-2 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5" role="grid" aria-label={format(month, "MMMM yyyy")}>
        {days.map((day) => {
          const inMonth = isSameMonth(day, month);
          const past = isBefore(day, today);
          const isSelected = selected ? isSameDay(day, selected) : false;
          const isToday = isSameDay(day, today);
          return (
            <button
              key={day.toISOString()}
              type="button"
              disabled={past}
              onClick={() => onSelect(format(day, "yyyy-MM-dd"))}
              aria-label={format(day, "EEEE, d MMMM yyyy")}
              aria-pressed={isSelected}
              className={`mx-auto grid size-8 lg:size-[30px] place-items-center rounded-full text-xs transition cursor-pointer disabled:cursor-default ${
                isSelected
                  ? "bg-[linear-gradient(135deg,#5a1a2b_0%,var(--color-brand-accent)_100%)] font-semibold text-white shadow-sm"
                  : past
                    ? "text-slate-300"
                    : isToday
                      ? "font-semibold text-brand-accent ring-1 ring-brand-accent/40 hover:bg-rose-50"
                      : inMonth
                        ? "text-slate-700 hover:bg-rose-50 hover:text-brand-accent"
                        : "text-slate-400 hover:bg-rose-50"
              }`}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs font-semibold">
        <button type="button" onClick={onClear} className="rounded-md px-2 py-1 text-slate-500 hover:text-slate-800 cursor-pointer">
          Clear
        </button>
        <button
          type="button"
          onClick={() => {
            setMonth(startOfMonth(today));
            onSelect(format(today, "yyyy-MM-dd"));
          }}
          className="rounded-md px-2 py-1 text-brand-accent hover:bg-rose-50 cursor-pointer"
        >
          Today
        </button>
      </div>
    </div>
  );
}

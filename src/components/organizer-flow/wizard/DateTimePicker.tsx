"use client";

// Date and time field for the event wizard: a field-styled button that opens a month calendar and/or an
// hour · minute · AM/PM picker, with Cancel / Apply. Values stay in the wizard's own formats (yyyy-mm-dd, HH:mm, IST).
import React, { useEffect, useRef, useState } from "react";
import { addDays, addMonths, endOfMonth, endOfWeek, format, isBefore, isSameDay, isSameMonth, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { cx } from "../ui/kit";
import { controlClass } from "../ui/form";

type Mode = "datetime" | "date" | "time";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const pad = (n: number) => String(n).padStart(2, "0");

/** "19:00" → { hour: 7, minute: 0, pm: true } */
function splitTime(time: string) {
  const [h, m] = time ? time.split(":").map(Number) : [19, 0];
  return { hour: h % 12 || 12, minute: m, pm: h >= 12 };
}
const joinTime = (hour: number, minute: number, pm: boolean) => `${pad((hour % 12) + (pm ? 12 : 0))}:${pad(minute)}`;

const showDate = (date: string) => (date ? format(parseISO(date), "dd/MM/yyyy") : "");
const showTime = (time: string) => {
  if (!time) return "";
  const t = splitTime(time);
  return `${pad(t.hour)}:${pad(t.minute)} ${t.pm ? "PM" : "AM"}`;
};

export function DateTimePicker({
  id,
  mode,
  date = "",
  time = "",
  minDate,
  maxDate,
  invalid,
  placeholder,
  align = mode === "time" ? "end" : "start",
  onApply,
  onClear,
}: {
  id?: string;
  mode: Mode;
  /** Which edge of the field the panel lines up with; "end" for fields in the right-hand column. */
  align?: "start" | "end";
  /** yyyy-mm-dd */
  date?: string;
  /** HH:mm, 24-hour */
  time?: string;
  /** yyyy-mm-dd; earlier days are disabled */
  minDate?: string;
  /** yyyy-mm-dd; later days are disabled */
  maxDate?: string;
  invalid?: boolean;
  placeholder?: string;
  onApply: (value: { date: string; time: string }) => void;
  /** Optional fields: shows "Clear" in the panel to empty the value */
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label =
    mode === "time" ? showTime(time) : mode === "date" ? showDate(date) : date ? [showDate(date), showTime(time)].filter(Boolean).join("  ·  ") : "";
  const Icon = mode === "time" ? Clock : CalendarDays;

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={controlClass(invalid, cx("flex h-11 items-center justify-between gap-2 px-3.5 text-left", open && !invalid && "border-brand-accent"))}
      >
        <span className={cx("truncate whitespace-pre", !label && "text-hint")}>{label || placeholder}</span>
        <Icon className="size-[18px] shrink-0 text-body" aria-hidden="true" />
      </button>
      {open && (
        <Panel
          mode={mode}
          date={date}
          time={time}
          minDate={minDate}
          maxDate={maxDate}
          align={align}
          onClear={
            onClear && (date || time)
              ? () => {
                  onClear();
                  setOpen(false);
                }
              : undefined
          }
          onCancel={() => setOpen(false)}
          onApply={(v) => {
            onApply(v);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Panel({
  mode,
  date,
  time,
  minDate,
  maxDate,
  align,
  onClear,
  onCancel,
  onApply,
}: {
  mode: Mode;
  date: string;
  time: string;
  minDate?: string;
  maxDate?: string;
  align: "start" | "end";
  onClear?: () => void;
  onCancel: () => void;
  onApply: (value: { date: string; time: string }) => void;
}) {
  const withDate = mode !== "time";
  const withTime = mode !== "date";
  const min = minDate ? parseISO(minDate) : null;
  const max = maxDate ? parseISO(maxDate) : null;
  const today = new Date();
  const initialDay = date ? parseISO(date) : min && isBefore(today, min) ? min : max && isBefore(max, today) ? max : today;

  const [day, setDay] = useState<Date | null>(date ? parseISO(date) : null);
  const [month, setMonth] = useState(() => startOfMonth(initialDay));
  const t = splitTime(time);
  const [hour, setHour] = useState(t.hour);
  const [minute, setMinute] = useState(t.minute);
  const [pm, setPm] = useState(t.pm);

  const pickedDate = day ? format(day, "yyyy-MM-dd") : "";
  const pickedTime = joinTime(hour, minute, pm);
  const ready = !withDate || !!day;

  const summary = [day && withDate ? format(day, "EEE, d MMM yyyy") : "", withTime ? `${pad(hour)}:${pad(minute)} ${pm ? "PM" : "AM"}` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="dialog"
      aria-label={mode === "time" ? "Select time" : "Select date"}
      className={cx(
        "absolute top-[calc(100%+8px)] z-30 rounded-xl border border-line-neutral bg-white p-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22)] max-sm:inset-x-0 sm:p-5",
        align === "end" ? "sm:right-0" : "sm:left-0",
        mode === "datetime" ? "sm:w-[546px]" : mode === "date" ? "sm:w-[322px]" : "sm:w-[260px]",
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row">
        {withDate && <Calendar month={month} setMonth={setMonth} day={day} setDay={setDay} min={min} max={max} />}
        {withTime && (
          <div className={cx("flex-1", withDate && "border-line-neutral max-sm:border-t max-sm:pt-4 sm:border-l sm:pl-5")}>
            <p className="text-[15px] font-semibold text-ink">Select time</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <p className="text-[11px] font-medium text-body">Hour</p>
              <p className="text-[11px] font-medium text-body">Min</p>
              <span />
              <TimeColumn label="Hour" values={HOURS} value={hour} onPick={setHour} />
              <TimeColumn label="Minute" values={MINUTES} value={minute} onPick={setMinute} />
              <div className="flex flex-col gap-1" role="listbox" aria-label="AM or PM">
                {[false, true].map((isPm) => (
                  <Cell key={String(isPm)} active={pm === isPm} onClick={() => setPm(isPm)}>
                    {isPm ? "PM" : "AM"}
                  </Cell>
                ))}
              </div>
            </div>
            <p className="mt-3 text-xs text-body">Indian Standard Time (IST)</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line-neutral pt-4">
        <div>
          <p className="text-[11px] text-body">Selected</p>
          <p className="text-[13px] font-semibold text-ink">{summary || "—"}</p>
        </div>
        <div className="flex items-center gap-3">
          {onClear && (
            <button type="button" onClick={onClear} className="h-10 px-1 text-sm font-medium text-brand-accent hover:underline">
              Clear
            </button>
          )}
          <button type="button" onClick={onCancel} className="h-10 rounded-lg border border-line-neutral bg-white px-5 text-sm font-medium text-ink transition-colors hover:bg-zinc-50">
            Cancel
          </button>
          <button
            type="button"
            disabled={!ready}
            onClick={() => onApply({ date: pickedDate, time: pickedTime })}
            className="h-10 rounded-lg bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] px-[26px] text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

function Calendar({
  month,
  setMonth,
  day,
  setDay,
  min,
  max,
}: {
  month: Date;
  setMonth: React.Dispatch<React.SetStateAction<Date>>;
  day: Date | null;
  setDay: (d: Date) => void;
  min: Date | null;
  max: Date | null;
}) {
  const days: Date[] = [];
  const last = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  for (let d = startOfWeek(month, { weekStartsOn: 1 }); !isBefore(last, d); d = addDays(d, 1)) days.push(d);
  const canGoBack = !min || isBefore(startOfMonth(min), month);
  const canGoForward = !max || isBefore(month, startOfMonth(max));
  const nav = "grid size-8 place-items-center rounded-md border border-line-neutral text-ink transition-colors hover:border-brand-accent hover:text-brand-accent disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="shrink-0 sm:w-[280px]">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" disabled={!canGoBack} onClick={() => setMonth((m) => addMonths(m, -1))} className={nav}>
          <ChevronLeft className="size-3.5" />
        </button>
        <p className="text-[15px] font-semibold text-ink" aria-live="polite">
          {format(month, "MMMM yyyy")}
        </p>
        <button type="button" aria-label="Next month" disabled={!canGoForward} onClick={() => setMonth((m) => addMonths(m, 1))} className={nav}>
          <ChevronRight className="size-3.5" />
        </button>
      </div>
      <div className="mt-4 grid grid-cols-7 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="pb-2 text-xs text-body">
            {w}
          </span>
        ))}
        {days.map((d) => {
          const outside = !isSameMonth(d, month);
          const disabled = (!!min && isBefore(d, min)) || (!!max && isBefore(max, d));
          const selected = !!day && isSameDay(d, day);
          return (
            <span key={d.toISOString()} className="grid h-10 place-items-center sm:h-11">
              <button
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                aria-label={format(d, "d MMMM yyyy")}
                onClick={() => {
                  setDay(d);
                  if (outside) setMonth(startOfMonth(d));
                }}
                className={cx(
                  "grid aspect-square w-full max-w-10 place-items-center rounded-full text-[13px] transition-colors",
                  selected
                    ? "bg-[linear-gradient(135deg,#421824_0%,#8E2A3B_100%)] font-semibold text-white"
                    : outside || disabled
                      ? "text-[#C4C4C4] hover:bg-zinc-50"
                      : "text-ink hover:bg-[#FDE8EE] hover:text-brand-accent",
                  disabled && "cursor-not-allowed hover:bg-transparent",
                )}
              >
                {format(d, "d")}
              </button>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Copies of the list stacked in a looping column; the user always scrolls inside the middle ones. */
const LOOP_COPIES = 5;
const LOOP_MIDDLE = 2;

/**
 * Endless scroll column: after the last value the first comes round again (…11, 12, 01, 02…), both ways.
 * It renders the values several times and, whenever the scroll drifts out of the middle copies, jumps back by one copy's height,
 * which looks seamless because every copy is identical. The picked value scrolls into view when the panel opens.
 */
function TimeColumn({ label, values, value, onPick }: { label: string; values: number[]; value: number; onPick: (v: number) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const copyHeight = () => {
    const copies = listRef.current?.querySelectorAll<HTMLElement>("[data-copy]");
    return copies && copies.length > 1 ? copies[1].offsetTop - copies[0].offsetTop : 0;
  };
  useEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>(`[data-copy='${LOOP_MIDDLE}'] [aria-selected='true']`);
    if (list && active) list.scrollTop = active.offsetTop - list.clientHeight / 2 + active.clientHeight / 2;
    // Only on open: picking a value shouldn't jump the list.
  }, []);
  const loop = () => {
    const list = listRef.current;
    const h = copyHeight();
    if (!list || !h) return;
    if (list.scrollTop < h) list.scrollTop += h;
    else if (list.scrollTop > h * (LOOP_COPIES - 2)) list.scrollTop -= h;
  };
  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label={label}
      onScroll={loop}
      className="relative flex max-h-[196px] flex-col gap-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {Array.from({ length: LOOP_COPIES }, (_, copy) => (
        <div key={copy} data-copy={copy} className="flex flex-col gap-1" aria-hidden={copy !== LOOP_MIDDLE || undefined}>
          {values.map((v) => (
            <Cell key={v} active={v === value} focusable={copy === LOOP_MIDDLE} onClick={() => onPick(v)}>
              {pad(v)}
            </Cell>
          ))}
        </div>
      ))}
    </div>
  );
}

function Cell({ active, focusable = true, onClick, children }: { active: boolean; focusable?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      tabIndex={focusable ? undefined : -1}
      onClick={onClick}
      className={cx(
        "h-9 shrink-0 rounded-md text-sm transition-colors",
        active ? "bg-[#FDE8EE] font-semibold text-brand-accent" : "text-ink hover:bg-zinc-50",
      )}
    >
      {children}
    </button>
  );
}

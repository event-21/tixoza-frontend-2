"use client";

// Date and time field for the event wizard: a field-styled button that opens a month calendar and/or an
// hour · minute · AM/PM picker. Every pick updates the field at once (no Apply); the panel closes on outside click or Esc.
// Values stay in the wizard's own formats (yyyy-mm-dd, HH:mm, IST). Days outside min/max are disabled, and a time
// outside the range is pulled back to its edge (e.g. a time earlier than now on today's date becomes now).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addDays, addMonths, endOfMonth, endOfWeek, format, isBefore, isSameDay, isSameMonth, isToday, parseISO, startOfMonth, startOfWeek } from "date-fns";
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

/** "yyyy-mm-ddTHH:mm": compares correctly as a plain string. */
const stamp = (date: string, time: string) => `${date}T${time || "00:00"}`;

const showDate = (date: string) => (date ? format(parseISO(date), "dd/MM/yyyy") : "");
const showTime = (time: string) => {
  if (!time) return "";
  const t = splitTime(time);
  return `${pad(t.hour)}:${pad(t.minute)} ${t.pm ? "PM" : "AM"}`;
};

export function DateTimePicker({
  id,
  "aria-label": ariaLabel,
  mode,
  date = "",
  time = "",
  minDate,
  minTime,
  maxDate,
  maxTime,
  invalid,
  placeholder,
  align = mode === "time" ? "end" : "start",
  defaultTime,
  floating,
  onChange,
  onClear,
}: {
  id?: string;
  /** For a field with no visible <label> (e.g. a filter bar). */
  "aria-label"?: string;
  /**
   * Inside a modal or any box that clips its content: the panel is rendered on <body> at a fixed position under the
   * field (flipping above when there's no room below) instead of inside the field's own box.
   */
  floating?: boolean;
  mode: Mode;
  /** Which edge of the field the panel lines up with; "end" for fields in the right-hand column. */
  align?: "start" | "end";
  /** yyyy-mm-dd */
  date?: string;
  /** HH:mm, 24-hour */
  time?: string;
  /** yyyy-mm-dd; earlier days are disabled */
  minDate?: string;
  /** HH:mm; on minDate, earlier times are pulled up to this */
  minTime?: string;
  /** yyyy-mm-dd; later days are disabled */
  maxDate?: string;
  /** HH:mm; on maxDate, later times are pulled down to this */
  maxTime?: string;
  invalid?: boolean;
  placeholder?: string;
  /** Time used when a date is picked before any time (HH:mm). Defaults to 07:00 PM. */
  defaultTime?: string;
  /** Called on every pick, with the value already kept inside min/max. */
  onChange: (value: { date: string; time: string }) => void;
  /** Optional fields: shows "Clear" in the panel to empty the value */
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [floatStyle, setFloatStyle] = useState<React.CSSProperties>({ visibility: "hidden" });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Floating panel: keep it under (or above) the field, inside the viewport, while the page or modal scrolls.
  useLayoutEffect(() => {
    if (!open || !floating) return;
    const place = () => {
      const field = rootRef.current?.getBoundingClientRect();
      const panel = panelRef.current;
      if (!field || !panel) return;
      const gap = 8;
      const width = Math.min(panel.offsetWidth, window.innerWidth - 2 * gap);
      const height = panel.offsetHeight;
      const preferred = align === "end" ? field.right - width : field.left;
      const left = Math.max(gap, Math.min(preferred, window.innerWidth - width - gap));
      const below = field.bottom + gap;
      const above = field.top - gap - height;
      // Below if it fits, else above; on a short screen where neither fits, slide it up so all of it stays on screen.
      const top = below + height <= window.innerHeight - gap ? below : above >= gap ? above : Math.max(gap, window.innerHeight - height - gap);
      setFloatStyle({ position: "fixed", top, left, width });
    };
    place();
    // The panel grows or shrinks with the month (5 or 6 week rows): place it again when its size changes.
    const resize = new ResizeObserver(place);
    if (panelRef.current) resize.observe(panelRef.current);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, floating, align]);

  const label =
    mode === "time" ? showTime(time) : mode === "date" ? showDate(date) : date ? [showDate(date), showTime(time)].filter(Boolean).join("  ·  ") : "";
  const Icon = mode === "time" ? Clock : CalendarDays;

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={controlClass(invalid, cx("flex h-11 items-center justify-between gap-2 px-3.5 text-left", open && !invalid && "border-brand-accent"))}
      >
        <span className={cx("truncate whitespace-pre", !label && "text-hint")}>{label || placeholder}</span>
        <Icon className="size-[18px] shrink-0 text-body" aria-hidden="true" />
      </button>
      {open &&
        (() => {
          const panel = (
        <Panel
          panelRef={panelRef}
          floatingStyle={floating ? floatStyle : undefined}
          mode={mode}
          date={date}
          time={time}
          minDate={minDate}
          minTime={minTime}
          maxDate={maxDate}
          maxTime={maxTime}
          defaultTime={defaultTime}
          align={align}
          onClear={
            onClear && (date || time)
              ? () => {
                  onClear();
                  setOpen(false);
                }
              : undefined
          }
          onDone={() => setOpen(false)}
          onChange={(v) => {
            onChange(v);
            // A date-only field is finished as soon as a day is picked.
            if (mode === "date") setOpen(false);
          }}
        />
          );
          return floating ? createPortal(panel, document.body) : panel;
        })()}
    </div>
  );
}

function Panel({
  panelRef,
  floatingStyle,
  mode,
  date,
  time,
  minDate,
  minTime,
  maxDate,
  maxTime,
  defaultTime,
  align,
  onClear,
  onDone,
  onChange,
}: {
  panelRef: React.RefObject<HTMLDivElement | null>;
  /** Set when the panel floats on <body>; replaces the absolute placement under the field. */
  floatingStyle?: React.CSSProperties;
  mode: Mode;
  date: string;
  time: string;
  minDate?: string;
  minTime?: string;
  maxDate?: string;
  maxTime?: string;
  defaultTime?: string;
  align: "start" | "end";
  onClear?: () => void;
  onDone: () => void;
  onChange: (value: { date: string; time: string }) => void;
}) {
  const withDate = mode !== "time";
  const withTime = mode !== "date";
  const min = minDate ? parseISO(minDate) : null;
  const max = maxDate ? parseISO(maxDate) : null;
  const today = new Date();
  const initialDay = date ? parseISO(date) : min && isBefore(today, min) ? min : max && isBefore(max, today) ? max : today;

  const [day, setDay] = useState<Date | null>(date ? parseISO(date) : null);
  const [month, setMonth] = useState(() => startOfMonth(initialDay));
  const t = splitTime(time || defaultTime || "");
  const [hour, setHour] = useState(t.hour);
  const [minute, setMinute] = useState(t.minute);
  const [pm, setPm] = useState(t.pm);

  /** Keep a pick inside min/max, show it in the columns, and send it to the field straight away. */
  const commit = (next: { day?: Date | null; hour?: number; minute?: number; pm?: boolean }) => {
    const d = next.day !== undefined ? next.day : day;
    let nextTime = joinTime(next.hour ?? hour, next.minute ?? minute, next.pm ?? pm);
    const nextDate = d ? format(d, "yyyy-MM-dd") : "";
    if (withTime && nextDate) {
      if (minDate && minTime && stamp(nextDate, nextTime) < stamp(minDate, minTime)) nextTime = minTime;
      if (maxDate && maxTime && stamp(nextDate, nextTime) > stamp(maxDate, maxTime)) nextTime = maxTime;
    }
    const c = splitTime(nextTime);
    setHour(c.hour);
    setMinute(c.minute);
    setPm(c.pm);
    if (next.day !== undefined) setDay(d);
    // A datetime field with no day yet keeps the time in the columns and writes nothing until a day is picked.
    if (withDate && !nextDate) return;
    onChange({ date: withDate ? nextDate : "", time: withTime ? nextTime : "" });
  };

  const summary = [day && withDate ? format(day, "EEE, d MMM yyyy") : "", withTime ? `${pad(hour)}:${pad(minute)} ${pm ? "PM" : "AM"}` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={mode === "time" ? "Select time" : "Select date"}
      style={floatingStyle}
      className={cx(
        "rounded-xl border border-line-neutral bg-surface p-4 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.22)] sm:p-5",
        floatingStyle
          ? "z-[120] max-h-[calc(100dvh-16px)] overflow-y-auto font-['Roboto',sans-serif] max-sm:w-[calc(100vw-16px)]"
          : cx("absolute top-[calc(100%+8px)] z-30 max-sm:inset-x-0", align === "end" ? "sm:right-0" : "sm:left-0"),
        mode === "datetime" ? "sm:w-[546px]" : mode === "date" ? "sm:w-[322px]" : "sm:w-[260px]",
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row">
        {withDate && <Calendar month={month} setMonth={setMonth} day={day} setDay={(d) => commit({ day: d })} min={min} max={max} />}
        {withTime && (
          <div className={cx("flex-1", withDate && "border-line-neutral max-sm:border-t max-sm:pt-4 sm:border-l sm:pl-5")}>
            <p className="text-[15px] font-semibold text-ink">Select time</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <p className="text-[11px] font-medium text-body">Hour</p>
              <p className="text-[11px] font-medium text-body">Min</p>
              <span />
              <TimeColumn label="Hour" values={HOURS} value={hour} onPick={(v) => commit({ hour: v })} />
              <TimeColumn label="Minute" values={MINUTES} value={minute} onPick={(v) => commit({ minute: v })} />
              <div className="flex flex-col gap-1" role="listbox" aria-label="AM or PM">
                {[false, true].map((isPm) => (
                  <Cell key={String(isPm)} active={pm === isPm} onClick={() => commit({ pm: isPm })}>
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
          {/* Picks are already saved; this only closes the panel (so does a click outside or Esc). */}
          <button type="button" onClick={onDone} className="h-10 rounded-lg border border-line-neutral bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-zinc-50">
            Close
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
                    : disabled
                      ? "cursor-not-allowed text-[#D4D4D8] line-through decoration-[#E4E4E7]"
                      : outside
                        ? "text-hint hover:bg-hex-fde8ee hover:text-brand-accent"
                        : "text-ink hover:bg-hex-fde8ee hover:text-brand-accent",
                  isToday(d) && !selected && !disabled && "font-semibold text-brand-accent ring-1 ring-inset ring-hex-f3c9d2",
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
        active ? "bg-hex-fde8ee font-semibold text-brand-accent" : "text-ink hover:bg-zinc-50",
      )}
    >
      {children}
    </button>
  );
}

"use client";

import React, { useState } from "react";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import {
  CATEGORY_META,
  LOCATION_LABELS,
  type EventCategory,
  type EventFormat,
  type EventLocation,
} from "@/data/events";
import { InlineCalendar } from "./InlineCalendar";
import { DATE_LABELS, PRICE_MAX, type DatePreset, type EventFilters } from "./filters";

interface FilterPanelProps {
  value: EventFilters;
  onChange: (next: EventFilters) => void;
  categoryCounts: Record<EventCategory | "all", number>;
}

const SectionLabel = ({ children, aside, className = "mb-2.5" }: { children: React.ReactNode; aside?: React.ReactNode; className?: string }) => (
  <div className={`flex items-center justify-between ${className}`}>
    <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">{children}</h3>
    {aside}
  </div>
);

function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-3.5 shrink-0 place-items-center rounded-full border transition-colors ${
        checked ? "border-brand-accent bg-brand-accent" : "border-slate-300 bg-white"
      }`}
    >
      {checked && <span className="size-1.5 rounded-full bg-white" />}
    </span>
  );
}

const FORMAT_LABELS: Record<EventFormat, string> = {
  "in-person": "In-Person Experience",
  online: "Online / Streaming",
};

export function FilterPanel({ value, onChange, categoryCounts }: FilterPanelProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const set = <K extends keyof EventFilters>(key: K, v: EventFilters[K]) => onChange({ ...value, [key]: v });

  const toggleFormat = (format: EventFormat) => {
    const formats = value.formats.includes(format)
      ? value.formats.filter((f) => f !== format)
      : [...value.formats, format];
    // At least one format must stay selected, otherwise nothing can ever match.
    if (formats.length) set("formats", formats);
  };

  const categories: (EventCategory | "all")[] = ["all", ...(Object.keys(CATEGORY_META) as EventCategory[])];
  const pricePct = (value.maxPrice / PRICE_MAX) * 100;

  return (
    <div className="divide-y divide-slate-100">
      {/* Category */}
      <fieldset className="pb-4 lg:pb-[13px]">
        <legend className="sr-only">Category</legend>
        <SectionLabel aside={<span className="text-[10px] text-slate-400">Select</span>}>Category</SectionLabel>
        <div className="flex flex-col lg:gap-0">
          {categories.map((cat) => {
            const checked = value.category === cat;
            return (
              <label
                key={cat}
                className={`flex h-8 cursor-pointer items-center gap-2 rounded-md px-1.5 text-xs transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent/40 ${
                  checked ? "bg-rose-50 text-brand-accent font-medium" : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  className="sr-only"
                  checked={checked}
                  onChange={() => set("category", cat)}
                />
                <Radio checked={checked} />
                <span className="flex-1 truncate">
                  {cat === "all" ? (
                    "All Categories"
                  ) : (
                    <>
                      <span aria-hidden="true" className="mr-1">{CATEGORY_META[cat].emoji}</span>
                      {CATEGORY_META[cat].label}
                    </>
                  )}
                </span>
                <span className={`text-[11px] ${checked ? "text-brand-accent" : "text-slate-400"}`}>
                  {categoryCounts[cat]}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Date */}
      <fieldset className="py-4">
        <legend className="sr-only">Date</legend>
        <SectionLabel>Date</SectionLabel>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(DATE_LABELS) as Exclude<DatePreset, "custom">[]).map((preset) => {
            const active = value.date === preset;
            return (
              <button
                key={preset}
                type="button"
                aria-pressed={active}
                onClick={() => set("date", active ? null : preset)}
                className={`h-9 lg:h-[30px] rounded-md border text-xs transition-colors cursor-pointer ${
                  active
                    ? "border-brand-accent bg-rose-50 text-brand-accent font-medium"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                {DATE_LABELS[preset]}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setCalendarOpen((o) => !o)}
            aria-expanded={calendarOpen}
            className={`col-span-2 flex h-9 lg:h-[30px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 ${
              value.date === "custom" || calendarOpen
                ? "border-brand-accent bg-rose-50 text-brand-accent font-medium"
                : "border-slate-300 text-slate-600 hover:border-slate-400"
            }`}
          >
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {value.date === "custom" && value.customDate
              ? new Date(`${value.customDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
              : "Custom Date"}
            <ChevronDown className={`size-3 transition-transform ${calendarOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {calendarOpen && (
            <div className="col-span-2 animate-fade-in">
              <InlineCalendar
                value={value.date === "custom" ? value.customDate : ""}
                onSelect={(iso) => {
                  onChange({ ...value, customDate: iso, date: "custom" });
                  setCalendarOpen(false);
                }}
                onClear={() => {
                  onChange({ ...value, customDate: "", date: value.date === "custom" ? null : value.date });
                  setCalendarOpen(false);
                }}
              />
            </div>
          )}
        </div>
      </fieldset>

      {/* Location */}
      <fieldset className="py-4 lg:pb-[9px]">
        <legend className="sr-only">Location</legend>
        <SectionLabel className="mb-2.5 lg:mb-1.5">Location</SectionLabel>
        <div className="flex flex-col lg:gap-0">
          {(Object.keys(LOCATION_LABELS) as EventLocation[]).map((loc) => {
            const checked = value.location === loc;
            return (
              <label
                key={loc}
                className={`flex h-8 lg:h-[22px] cursor-pointer items-center gap-2 text-xs has-[:focus-visible]:underline ${
                  checked ? "text-brand-accent font-medium" : "text-slate-700"
                }`}
              >
                <input
                  type="radio"
                  name="location"
                  className="sr-only"
                  checked={checked}
                  onChange={() => set("location", loc)}
                />
                <Radio checked={checked} />
                {LOCATION_LABELS[loc]}
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price */}
      <div className="py-4 lg:pb-1.5">
        <SectionLabel
          className="mb-2.5 lg:mb-3"
          aside={
            <span className="text-xs font-semibold text-brand-accent">
              ₹0 - ₹{value.maxPrice.toLocaleString("en-IN")}
              {value.maxPrice === PRICE_MAX ? "+" : ""}
            </span>
          }
        >
          Price Range
        </SectionLabel>
        <input
          type="range"
          min={0}
          max={PRICE_MAX}
          step={250}
          value={value.maxPrice}
          onChange={(e) => set("maxPrice", Number(e.target.value))}
          aria-label="Maximum ticket price"
          aria-valuetext={`Up to ₹${value.maxPrice}`}
          className="range-brand w-full"
          style={{ "--range-pct": `${pricePct}%` } as React.CSSProperties}
        />
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>₹0 (Free)</span>
          <span>₹5,000+</span>
        </div>
      </div>

      {/* Format */}
      <fieldset className="pt-4 lg:pt-[13px]">
        <legend className="sr-only">Event format</legend>
        <SectionLabel className="mb-2.5 lg:mb-1.5">Event Format</SectionLabel>
        <div className="flex flex-col lg:gap-0">
          {(Object.keys(FORMAT_LABELS) as EventFormat[]).map((format) => {
            const checked = value.formats.includes(format);
            return (
              <label
                key={format}
                className="flex h-8 lg:h-6 cursor-pointer items-center gap-2 text-xs text-slate-700 has-[:focus-visible]:underline"
              >
                <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggleFormat(format)} />
                <span
                  aria-hidden="true"
                  className={`grid size-3.5 place-items-center rounded-[3px] border transition-colors ${
                    checked ? "border-brand-accent bg-brand-accent text-white" : "border-slate-300 bg-white"
                  }`}
                >
                  {checked && <Check className="size-2.5 stroke-[3]" />}
                </span>
                {FORMAT_LABELS[format]}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

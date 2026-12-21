"use client";

import React, { useState } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Bone } from "@/components/ui/skeletons";
import { InlineCalendar } from "./InlineCalendar";
import {
  categoryOptions,
  DATE_LABELS,
  type DatePreset,
  type EventFacets,
  type EventFilters,
} from "./filters";

interface FilterPanelProps {
  value: EventFilters;
  onChange: (next: EventFilters) => void;
  facets: EventFacets;
  /** Cities are still loading: show placeholder chips after "All Cities". */
  loading?: boolean;
}

const PRICE_STEP = 250;

/** Category chips shown before "more": enough for two or three rows. */
const CATEGORIES_SHOWN = 8;

/** Cities shown before "more", like the category chips. */
const CITIES_SHOWN = 8;

/** Placeholder chips for a facet list that is still loading. */
function FacetChips({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Bone key={i} className={`h-8 rounded-full ${i % 2 ? "w-16" : "w-24"}`} />
      ))}
    </>
  );
}

/** One selectable chip (Category, Location): a hidden radio inside a pill-shaped label. */
const chipClass = (checked: boolean) =>
  `flex h-8 cursor-pointer items-center rounded-full border px-3 text-xs transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent/40 ${
    checked
      ? "border-brand-accent bg-rose-50 font-medium text-brand-accent"
      : "border-slate-200 bg-surface text-slate-700 hover:border-slate-300"
  }`;

/** "+N more" / "Show less" toggle at the end of a chip row. */
function MoreChip({ open, hidden, onToggle }: { open: boolean; hidden: number; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-medium text-brand-accent hover:bg-rose-50"
    >
      {open ? "Show less" : `+${hidden} more`}
      <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
    </button>
  );
}

const SectionLabel = ({ children, aside, className = "mb-2.5" }: { children: React.ReactNode; aside?: React.ReactNode; className?: string }) => (
  <div className={`flex items-center justify-between ${className}`}>
    <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">{children}</h3>
    {aside}
  </div>
);

export function FilterPanel({ value, onChange, facets, loading = false }: FilterPanelProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [allCategories, setAllCategories] = useState(false);
  const [allCities, setAllCities] = useState(false);
  const set = <K extends keyof EventFilters>(key: K, v: EventFilters[K]) => onChange({ ...value, [key]: v });

  // Categories that have events come first; the chosen one always stays visible when the list is folded.
  const live = new Set(facets.categories.map((c) => c.toLowerCase()));
  const options = categoryOptions(facets.categories);
  const ordered = [...options.filter((o) => live.has(o.value.toLowerCase())), ...options.filter((o) => !live.has(o.value.toLowerCase()))];
  const isChosen = (v: string) => value.category.toLowerCase() === v.toLowerCase();
  const folded = ordered.slice(0, CATEGORIES_SHOWN);
  const chosen = ordered.find((o) => isChosen(o.value));
  if (chosen && !folded.includes(chosen)) folded.push(chosen);
  const hidden = ordered.length - folded.length;
  const categories = [{ value: "all", label: "All" }, ...(allCategories ? ordered : folded)];
  // Same folding as categories; the chosen city always stays visible.
  const foldedCities = facets.cities.slice(0, CITIES_SHOWN);
  if (value.location !== "all" && facets.cities.includes(value.location) && !foldedCities.includes(value.location)) foldedCities.push(value.location);
  const hiddenCities = facets.cities.length - foldedCities.length;
  const locations = ["all", ...(allCities ? facets.cities : foldedCities)];
  const cap = facets.priceCap;
  const shownPrice = Math.min(value.maxPrice ?? cap, cap);
  // Kept a step below the maximum so the two thumbs never swap places.
  const minShown = Math.min(value.minPrice ?? 0, shownPrice - PRICE_STEP);

  return (
    <div className="divide-y divide-slate-100">
      {/* Category */}
      <fieldset className="pb-4 lg:pb-[13px]">
        <legend className="sr-only">Category</legend>
        <SectionLabel aside={<span className="text-[10px] text-slate-400">Select</span>}>Category</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => {
            const checked = isChosen(cat.value);
            return (
              <label key={cat.value} className={chipClass(checked)}>
                <input
                  type="radio"
                  name="category"
                  className="sr-only"
                  checked={checked}
                  onChange={() => set("category", cat.value)}
                />
                {cat.label}
              </label>
            );
          })}
          {(hidden > 0 || allCategories) && <MoreChip open={allCategories} hidden={hidden} onToggle={() => setAllCategories((v) => !v)} />}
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
                    : "border-slate-200 bg-surface text-slate-700 hover:border-slate-300"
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
      <fieldset className="py-4 lg:pb-[13px]">
        <legend className="sr-only">Location</legend>
        <SectionLabel aside={<span className="text-[10px] text-slate-400">Select</span>}>Location</SectionLabel>
        <div className="flex flex-wrap gap-1.5">
          {locations.map((loc) => {
            const checked = value.location === loc;
            return (
              <label key={loc} className={chipClass(checked)}>
                <input
                  type="radio"
                  name="location"
                  className="sr-only"
                  checked={checked}
                  onChange={() => set("location", loc)}
                />
                {loc === "all" ? "All Cities" : loc}
              </label>
            );
          })}
          {loading && <FacetChips count={4} />}
          {(hiddenCities > 0 || allCities) && <MoreChip open={allCities} hidden={hiddenCities} onToggle={() => setAllCities((v) => !v)} />}
        </div>
      </fieldset>

      {/* Price */}
      <div className="pt-4 lg:pb-1.5">
        <SectionLabel
          className="mb-2.5 lg:mb-3"
          aside={
            <span className="text-xs font-semibold text-brand-accent">
              ₹{minShown.toLocaleString("en-IN")} - ₹{shownPrice.toLocaleString("en-IN")}
            </span>
          }
        >
          Price Range
        </SectionLabel>
        {/* Two range inputs share one track: the left thumb sets the minimum, the right one the maximum. */}
        <div
          className="relative h-5"
          style={{ "--range-lo": `${(minShown / cap) * 100}%`, "--range-hi": `${(shownPrice / cap) * 100}%` } as React.CSSProperties}
        >
          <div aria-hidden="true" className="range-dual-track absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 rounded-full" />
          <input
            type="range"
            min={0}
            max={cap}
            step={PRICE_STEP}
            value={minShown}
            onChange={(e) => {
              const next = Math.min(Number(e.target.value), shownPrice - PRICE_STEP);
              onChange({ ...value, minPrice: next <= 0 ? null : next });
            }}
            aria-label="Minimum ticket price"
            aria-valuetext={`From ₹${minShown}`}
            // When both thumbs meet at the top end, the minimum must sit on top or it can never be dragged back down.
            className={`range-dual absolute inset-0 w-full ${minShown > cap / 2 ? "z-20" : "z-10"}`}
          />
          <input
            type="range"
            min={0}
            max={cap}
            step={PRICE_STEP}
            value={shownPrice}
            onChange={(e) => {
              const next = Math.max(Number(e.target.value), minShown + PRICE_STEP);
              onChange({ ...value, maxPrice: next >= cap ? null : next });
            }}
            aria-label="Maximum ticket price"
            aria-valuetext={`Up to ₹${shownPrice}`}
            className="range-dual absolute inset-0 z-10 w-full"
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>₹0 (Free)</span>
          <span>₹{facets.priceCap.toLocaleString("en-IN")}</span>
        </div>
      </div>

    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ALL_EVENTS, CATEGORY_META, LOCATION_LABELS, type EventCategory } from "@/data/events";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { EventCard } from "./EventCard";
import { FilterPanel } from "./FilterPanel";
import {
  DATE_LABELS,
  DEFAULT_FILTERS,
  PRICE_MAX,
  SORT_OPTIONS,
  applyFilters,
  countActiveFilters,
  type EventFilters,
  type SortKey,
} from "./filters";

const PAGE_SIZE = 9;
/** Scrolled navbar height (60px) + 16px breathing room */
const NAVBAR_OFFSET = 76;

export function EventsListing() {
  const [applied, setApplied] = useState<EventFilters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<EventFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortKey>("recommended");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [liked, setLiked] = useState<string[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);

  const results = useMemo(() => applyFilters(ALL_EVENTS, applied, sort), [applied, sort]);
  const draftResultCount = useMemo(() => applyFilters(ALL_EVENTS, draft, sort).length, [draft, sort]);

  const categoryCounts = useMemo(() => {
    const inLocation = ALL_EVENTS.filter((e) => e.location === draft.location);
    const counts = { all: inLocation.length } as Record<EventCategory | "all", number>;
    (Object.keys(CATEGORY_META) as EventCategory[]).forEach((c) => {
      counts[c] = inLocation.filter((e) => e.category === c).length;
    });
    return counts;
  }, [draft.location]);

  const activeCount = countActiveFilters(applied);
  const shown = results.slice(0, visible);
  const progress = results.length ? Math.round((shown.length / results.length) * 100) : 0;

  const commit = (next: EventFilters) => {
    setApplied(next);
    setDraft(next);
    setVisible(PAGE_SIZE);
  };
  const clearAll = () => commit(DEFAULT_FILTERS);

  // Sticky offset for the desktop sidebar. When it fits, it pins 16px below the scrolled
  // navbar (60px). When it is taller than the viewport, a negative top lets it scroll with
  // the page until its bottom (Apply Filters) is 16px above the fold, then it pins there.
  const asideRef = useRef<HTMLElement>(null);
  const [stickyTop, setStickyTop] = useState(NAVBAR_OFFSET);
  useEffect(() => {
    const aside = asideRef.current;
    if (!aside) return;
    const update = () =>
      setStickyTop(Math.min(NAVBAR_OFFSET, window.innerHeight - aside.offsetHeight - 16));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(aside);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const chips: { key: string; label: string; onRemove?: () => void }[] = [
    { key: "location", label: LOCATION_LABELS[applied.location].replace(/ \(.*\)$/, "") },
    ...(applied.category !== "all"
      ? [{ key: "category", label: CATEGORY_META[applied.category].label.split(" ")[0], onRemove: () => commit({ ...applied, category: "all" }) }]
      : []),
    ...(applied.date
      ? [{
          key: "date",
          label: applied.date === "custom" ? applied.customDate : DATE_LABELS[applied.date],
          onRemove: () => commit({ ...applied, date: null, customDate: "" }),
        }]
      : []),
    ...(applied.maxPrice < PRICE_MAX
      ? [{ key: "price", label: `Up to ₹${applied.maxPrice.toLocaleString("en-IN")}`, onRemove: () => commit({ ...applied, maxPrice: PRICE_MAX }) }]
      : []),
    ...(applied.formats.length === 1
      ? [{ key: "format", label: applied.formats[0] === "online" ? "Online" : "In-Person", onRemove: () => commit({ ...applied, formats: DEFAULT_FILTERS.formats }) }]
      : []),
  ];

  const filterHeader = (
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
        Filters
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-100 px-1.5 text-[11px] font-semibold text-brand-accent">
          {countActiveFilters(draft)}
        </span>
      </h2>
      <button
        type="button"
        onClick={() => setDraft(DEFAULT_FILTERS)}
        className="text-xs font-semibold text-brand-accent hover:text-brand-deep cursor-pointer"
      >
        Clear all
      </button>
    </div>
  );

  return (
    <section aria-label="All events" className="mt-10 sm:mt-[47px] grid items-start gap-6 lg:grid-cols-[260px_1fr] xl:grid-cols-[300px_1fr] lg:gap-7 xl:gap-9">
      {/* Desktop sidebar */}
      {/* Sticky without an inner scrollbar: see `stickyTop` for how tall sidebars are handled. */}
      <aside
        ref={asideRef}
        style={{ top: stickyTop }}
        className="hidden lg:block sticky rounded-xl border border-slate-200 bg-white p-5 pb-[18px] shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.05)]"
      >
        {filterHeader}
        <div className="mt-4 mb-[13px] h-px bg-slate-100" />
        <FilterPanel value={draft} onChange={setDraft} categoryCounts={categoryCounts} />
        <button
          type="button"
          onClick={() => commit(draft)}
          className="mt-1.5 h-7 w-full rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] text-xs font-semibold text-white shadow-sm transition hover:opacity-95 active:scale-[0.99] cursor-pointer"
        >
          Apply Filters
        </button>
      </aside>

      <div className="min-w-0">
        {/* Results header */}
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-4 sm:px-5 sm:pt-[21px] sm:pb-5 shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.05)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-[23px] font-bold leading-7 tracking-[-0.01em] text-slate-900">
                Upcoming Events in Ahmedabad
              </h2>
              <p className="mt-1 text-xs text-slate-500" aria-live="polite">
                Showing <span className="font-semibold text-slate-800">{results.length} curated events</span> matching your selection
              </p>
            </div>

            <div className="flex w-full sm:w-auto items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(applied);
                  setSheetOpen(true);
                }}
                className="lg:hidden inline-flex h-10 flex-none items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 active:scale-[0.98] transition cursor-pointer"
              >
                <SlidersHorizontal className="size-4 text-brand-accent" />
                Filters
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-100 px-1.5 text-[11px] font-semibold text-brand-accent">
                  {activeCount}
                </span>
              </button>
              <div className="flex flex-1 sm:flex-none items-center gap-2">
                <span id="sort-label" className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap">
                  Sort by:
                </span>
                <Select
                  items={SORT_OPTIONS}
                  value={sort}
                  onValueChange={(value) => {
                    if (!value) return;
                    setSort(value as SortKey);
                    setVisible(PAGE_SIZE);
                  }}
                >
                  <SelectTrigger
                    aria-label="Sort events"
                    className="h-10! sm:h-8! w-full sm:w-[148px] cursor-pointer rounded-lg border-slate-200 bg-slate-50 pl-3 text-sm sm:text-xs font-semibold text-slate-800 hover:bg-slate-100 data-popup-open:border-brand-accent/50"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    align="end"
                    alignItemWithTrigger={false}
                    className="min-w-[180px] rounded-xl p-1 shadow-lg ring-slate-200"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="h-10 sm:h-8 cursor-pointer rounded-lg pl-2.5 text-sm sm:text-xs text-slate-700 data-selected:font-semibold data-selected:text-brand-accent"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="mt-4 sm:mt-[18px] border-t border-slate-100 pt-3.5 flex items-center gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
            <span className="text-xs text-slate-400 shrink-0">Active:</span>
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex h-7 sm:h-6 shrink-0 items-center gap-1.5 rounded-full border border-brand-accent/30 bg-rose-50 pl-2.5 pr-1.5 text-xs text-brand-accent"
              >
                {chip.label}
                {chip.onRemove ? (
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Remove ${chip.label} filter`}
                    className="grid size-5 place-items-center rounded-full hover:bg-rose-100 cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                ) : (
                  <span className="w-1" />
                )}
              </span>
            ))}
            {chips.length > 1 && (
              <button
                type="button"
                onClick={clearAll}
                className="shrink-0 px-1 text-xs font-medium text-brand-accent hover:text-brand-deep cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Results grid */}
        {shown.length > 0 ? (
          <div className="mt-4 sm:mt-[26px] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 xl:gap-[21px]">
            {shown.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                liked={liked.includes(event.id)}
                onToggleLike={() =>
                  setLiked((prev) =>
                    prev.includes(event.id) ? prev.filter((id) => id !== event.id) : [...prev, event.id]
                  )
                }
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 sm:mt-[26px] flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-brand-accent">
              <SearchX className="size-6" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-slate-900">No events match these filters</h3>
            <p className="mt-1 max-w-xs text-sm text-slate-500">Try a different date, widen the price range or pick another category.</p>
            <button
              type="button"
              onClick={clearAll}
              className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Pagination */}
        {results.length > 0 && (
          <div className="mx-auto mt-8 sm:mt-10 flex max-w-[320px] flex-col items-center">
            <div className="flex w-full justify-between text-[11px]">
              <span className="text-slate-500">
                Showing {shown.length} of {results.length} events
              </span>
              <span className="font-semibold text-brand-accent">{progress}%</span>
            </div>
            <div
              className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-rose-100"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Events loaded"
            >
              <div className="h-full min-w-2.5 rounded-full bg-brand-accent transition-[width] duration-500" style={{ width: `${progress}%` }} />
            </div>
            {shown.length < results.length && (
              <button
                type="button"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="mt-4 inline-flex h-11 sm:h-10 w-full sm:w-[195px] items-center justify-center gap-1.5 rounded-full border border-brand-accent bg-white text-sm font-semibold text-brand-accent transition hover:bg-rose-50 active:scale-[0.98] cursor-pointer"
              >
                Load More Events
                <ChevronDown className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile / tablet filter bottom sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        label="Filters"
        className="lg:hidden"
        header={filterHeader}
        footer={
          <button
            type="button"
            onClick={() => {
              commit(draft);
              setSheetOpen(false);
            }}
            className="h-12 w-full rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] text-sm font-semibold text-white shadow-sm active:scale-[0.99] cursor-pointer"
          >
            Show {draftResultCount} events
          </button>
        }
      >
        <FilterPanel value={draft} onChange={setDraft} categoryCounts={categoryCounts} />
      </BottomSheet>
    </section>
  );
}

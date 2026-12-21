"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listEvents, listEventsPage, toEventCard } from "@/lib/api/events";
import { getEventsMeta } from "@/lib/api/platform";
import type { EventListParams } from "@/lib/api/types";
import { useSelectedCity } from "@/lib/selectedCity";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Bone } from "@/components/ui/skeletons";
import { EventCard } from "./EventCard";
import { FilterPanel } from "./FilterPanel";
import {
  categoryLabel,
  DATE_LABELS,
  DEFAULT_FILTERS,
  DEFAULT_PRICE_CAP,
  EMPTY_FACETS,
  SORT_OPTIONS,
  countActiveFilters,
  priceLabel,
  splitAtToday,
  toListParams,
  type DatePreset,
  type EventFacets,
  type EventFilters,
  type SortKey,
} from "./filters";

const PAGE_SIZE = 9;
/** Scrolled navbar height (60px) + 16px breathing room */
const NAVBAR_OFFSET = 76;
const PRICE_STEP = 250;

function useEventPages(section: string, params: EventListParams | null) {
  return useInfiniteQuery({
    queryKey: ["events", section, params],
    queryFn: ({ pageParam }) => (pageParam ? listEventsPage(pageParam) : listEvents({ ...params, page_size: PAGE_SIZE })),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next,
    enabled: !!params,
  });
}

/** `search` is the q in the URL; the header's search box sets it. */
export function EventsListing({
  search = "",
  category,
  date,
}: {
  search?: string;
  /** Starting date preset, e.g. from the home page's "Tonight" / "Weekend" pills (?date=today). */
  date?: DatePreset;
  /** Category pages (/movies, /sports, …): names to start filtered on, first one preferred. Matched to the API's own spelling once events/meta loads. */
  category?: string[];
}) {
  const router = useRouter();
  const [selectedCity, setSelectedCity] = useSelectedCity();
  const initialFilters: EventFilters = { ...DEFAULT_FILTERS, ...(category?.length ? { category: category[0] } : {}), ...(date ? { date } : {}) };
  const [filters, setFilters] = useState<EventFilters>(initialFilters);
  const [draft, setDraft] = useState<EventFilters>(initialFilters);
  const [sort, setSort] = useState<SortKey>("recommended");
  const [sheetOpen, setSheetOpen] = useState(false);
  // The city lives in the shared selection, so the navbar and this list can't disagree.
  const applied = useMemo(() => ({ ...filters, location: selectedCity ?? "all" }), [filters, selectedCity]);

  // Filtering, sorting and paging happen on the server (cursor pagination, no total count).
  const { fromToday, beforeToday } = useMemo(
    () => splitAtToday({ ...toListParams(applied, sort), q: search || undefined }),
    [applied, sort, search],
  );
  const query = useEventPages("from-today", fromToday);
  const earlier = useEventPages("before-today", beforeToday);
  const fromTodayCards = useMemo(() => query.data?.pages.flatMap((p) => p.results.map(toEventCard)) ?? [], [query.data]);
  const beforeTodayCards = useMemo(() => earlier.data?.pages.flatMap((p) => p.results.map(toEventCard)) ?? [], [earlier.data]);
  // end_at decides: an event that started days ago can still be running, one that started this morning can be over.
  const shown = useMemo(() => [...beforeTodayCards, ...fromTodayCards].filter((e) => !e.ended), [beforeTodayCards, fromTodayCards]);
  const past = useMemo(() => [...fromTodayCards, ...beforeTodayCards].filter((e) => e.ended), [beforeTodayCards, fromTodayCards]);

  // A failed meta call only costs the filter choices; the list still works.
  const meta = useQuery({ queryKey: ["events-meta"], queryFn: getEventsMeta, staleTime: 5 * 60_000, retry: false });
  const facets = useMemo<EventFacets>(() => {
    if (!meta.data) return EMPTY_FACETS;
    const { categories, cities, city_counts, price_max } = meta.data;
    return {
      categories,
      // city_counts covers upcoming events only, so it never offers a city with nothing to show.
      cities: city_counts?.length ? city_counts.map((c) => c.city) : cities,
      priceCap: price_max > 0 ? Math.ceil(price_max / PRICE_STEP) * PRICE_STEP : DEFAULT_PRICE_CAP,
    };
  }, [meta.data]);

  // Categories are free text: switch the page's starting category to the spelling the API uses ("Sport", "Theatre"…).
  const [categoryMatched, setCategoryMatched] = useState(false);
  if (category?.length && !categoryMatched && meta.data) {
    setCategoryMatched(true);
    const names = category.map((c) => c.toLowerCase());
    const match = meta.data.categories.find((c) => names.includes(c.toLowerCase()));
    if (match && filters.category === category[0] && match !== category[0]) {
      setFilters((f) => ({ ...f, category: match }));
      setDraft((d) => ({ ...d, category: match }));
    }
  }

  const activeCount = countActiveFilters(applied);

  const commit = (next: EventFilters) => {
    setFilters(next);
    setDraft(next);
    setSelectedCity(next.location === "all" ? null : next.location);
  };
  const clearSearch = () => router.push("/events");
  const clearAll = () => {
    commit(DEFAULT_FILTERS);
    if (search) clearSearch();
  };

  // Sticky offset for the desktop sidebar. When it fits, it pins 16px below the scrolled
  // navbar (60px). When it is taller than the viewport, a negative top lets it scroll with
  // the page until its bottom is 16px above the fold, then it pins there.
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

  // Lazy loading: the next page loads only when the end of the grid is on screen AND the user is
  // scrolling over the cards. Scrolling anywhere else (sidebar, margins) just scrolls the page, so the
  // footer stays reachable. A short skeleton phase makes each new batch visible as it arrives.
  const gridRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const nearEndRef = useRef(false);
  const loadingMore = query.isFetchingNextPage;
  const hasMore = !!query.hasNextPage;
  const { fetchNextPage } = query;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      nearEndRef.current = entry.isIntersecting;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, shown.length]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !hasMore || loadingMore) return;
    let touchY = 0;
    const tryLoad = () => {
      if (!nearEndRef.current) return;
      fetchNextPage();
    };
    const onWheel = (e: WheelEvent) => e.deltaY > 0 && tryLoad();
    const onTouchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
    const onTouchMove = (e: TouchEvent) => (e.touches[0]?.clientY ?? 0) < touchY && tryLoad();
    grid.addEventListener("wheel", onWheel, { passive: true });
    grid.addEventListener("touchstart", onTouchStart, { passive: true });
    grid.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      grid.removeEventListener("wheel", onWheel);
      grid.removeEventListener("touchstart", onTouchStart);
      grid.removeEventListener("touchmove", onTouchMove);
    };
  }, [hasMore, loadingMore, shown.length, fetchNextPage]);

  const chips: { key: string; label: string; onRemove?: () => void }[] = [
    ...(search ? [{ key: "search", label: `“${search}”`, onRemove: clearSearch }] : []),
    ...(applied.location !== "all"
      ? [{ key: "location", label: applied.location, onRemove: () => commit({ ...applied, location: "all" }) }]
      : []),
    ...(applied.category !== "all"
      ? [{ key: "category", label: categoryLabel(applied.category, facets.categories), onRemove: () => commit({ ...applied, category: "all" }) }]
      : []),
    ...(applied.date
      ? [{
          key: "date",
          label:
            applied.date === "custom"
              ? new Date(`${applied.customDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
              : DATE_LABELS[applied.date],
          onRemove: () => commit({ ...applied, date: null, customDate: "" }),
        }]
      : []),
    ...(applied.minPrice !== null || applied.maxPrice !== null
      ? [{
          key: "price",
          label: priceLabel(applied.minPrice, applied.maxPrice),
          onRemove: () => commit({ ...applied, minPrice: null, maxPrice: null }),
        }]
      : []),
  ];

  const filterHeader = (count: number, onClear: () => void) => (
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
        Filters
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-100 px-1.5 text-xs font-semibold text-brand-accent">
          <span className="sr-only">(</span>
          {count}
          <span className="sr-only"> active)</span>
        </span>
      </h2>
      <button
        type="button"
        onClick={onClear}
        className="-my-2 inline-flex min-h-11 items-center px-1 text-xs font-semibold text-brand-accent hover:text-brand-deep cursor-pointer"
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
        className="hidden lg:block sticky rounded-xl border border-slate-200 bg-surface p-5 pb-[18px] shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.05)]"
      >
        {filterHeader(activeCount, clearAll)}
        <div className="mt-4 mb-[13px] h-px bg-slate-100" />
        {/* Desktop filters apply instantly on every change */}
        <FilterPanel value={applied} onChange={commit} facets={facets} loading={meta.isPending} />
      </aside>

      <div className="min-w-0">
        {/* Results header */}
        <div className="rounded-xl border border-slate-200 bg-surface p-3.5 sm:px-5 sm:pt-[21px] sm:pb-5 shadow-[0px_2px_10px_-2px_rgba(15,23,42,0.05)]">
          <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <h2 className="text-base sm:text-[23px] font-bold leading-6 sm:leading-7 tracking-[-0.01em] text-slate-900">
                {applied.location === "all" ? "Upcoming Events" : `Upcoming Events in ${applied.location}`}
              </h2>
              {search && <p className="mt-0.5 truncate text-sm text-slate-700">Results for “{search}”</p>}
              <p className="mt-0.5 sm:mt-1 text-xs text-slate-500" aria-live="polite">
                {query.isLoading ? (
                  <Bone className="inline-block h-3 w-52 align-middle" />
                ) : (
                  <>
                    Showing <span className="font-semibold text-slate-800">{shown.length}{hasMore ? "+" : ""} {shown.length === 1 && !hasMore ? "event" : "events"}</span> matching your selection
                  </>
                )}
              </p>
            </div>

            <div className="flex w-full sm:w-auto items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDraft(applied);
                  setSheetOpen(true);
                }}
                className="lg:hidden inline-flex h-10 flex-none items-center justify-center gap-2 rounded-lg border border-slate-200 bg-surface px-3.5 text-sm font-medium text-slate-800 active:scale-[0.98] transition cursor-pointer"
              >
                <SlidersHorizontal className="size-4 text-brand-accent" />
                Filters
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-100 px-1.5 text-xs font-semibold text-brand-accent">
                  <span className="sr-only">(</span>
                  {activeCount}
                  <span className="sr-only"> active)</span>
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

          {/* Phones: the row only appears once a filter is set ("Active: None" was a whole row saying nothing). */}
          <div
            className={`mt-3 sm:mt-[18px] border-t border-slate-100 pt-3 sm:pt-3.5 items-center gap-2 overflow-x-auto scrollbar-none -mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:flex-wrap ${
              chips.length ? "flex" : "hidden sm:flex"
            }`}
          >
            <span className="text-xs text-slate-400 shrink-0">Active:</span>
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex h-8 sm:h-6 shrink-0 items-center gap-1 sm:gap-1.5 rounded-full border border-brand-accent/30 bg-rose-50 pl-3 sm:pl-2.5 pr-0.5 sm:pr-1.5 text-xs text-brand-accent"
              >
                {chip.label}
                {chip.onRemove ? (
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Remove ${chip.label} filter`}
                    // 28px on phones (44px hit area) so the × is easy to hit; 20px inside the shorter desktop chip.
                    className="relative grid size-7 sm:size-5 place-items-center rounded-full hover:bg-rose-100 cursor-pointer before:absolute before:-inset-2 before:content-[''] sm:before:-inset-1"
                  >
                    <X className="size-3.5 sm:size-3" />
                  </button>
                ) : (
                  <span className="w-1" />
                )}
              </span>
            ))}
            {chips.length === 0 && <span className="text-xs text-slate-500">None</span>}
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
        {query.isLoading ? (
          <div className="mt-3 sm:mt-[26px] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 xl:gap-[21px]">
            {Array.from({ length: 6 }, (_, i) => <EventCardSkeleton key={i} />)}
          </div>
        ) : query.isError ? (
          <div role="alert" className="mt-3 sm:mt-[26px] flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-surface px-6 py-14 text-center">
            <h3 className="text-base font-semibold text-slate-900">Couldn&apos;t load events</h3>
            <p className="mt-1 max-w-xs text-sm text-slate-500">Please check your connection and try again.</p>
            <button
              type="button"
              onClick={() => query.refetch()}
              className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : shown.length > 0 ? (
          <div
            ref={gridRef}
            aria-busy={loadingMore}
            className="mt-3 sm:mt-[26px] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 xl:gap-[21px]"
          >
            {shown.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
            {loadingMore && Array.from({ length: 3 }, (_, i) => <EventCardSkeleton key={`sk-${i}`} />)}
            {/* Marks the end of the grid for lazy loading */}
            {hasMore && <div ref={sentinelRef} className="col-span-full h-px -mt-px" aria-hidden="true" />}
          </div>
        ) : (
          <div className="mt-3 sm:mt-[26px] flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-surface px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-brand-accent">
              <SearchX className="size-6" />
            </span>
            {/* On a category page whose only filters are the page's own category (and the chosen city), nothing was
                narrowed by the visitor: say the category is empty here rather than asking them to change filters. */}
            {category?.length && chips.every((c) => c.key === "category" || c.key === "location") && chips.some((c) => c.key === "category") ? (
              <>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  No events in {categoryLabel(applied.category, facets.categories)}{applied.location !== "all" ? ` for ${applied.location}` : ""} yet
                </h3>
                <p className="mt-1 max-w-xs text-sm text-slate-500">New events are added every week. Meanwhile, see what else is on.</p>
                <Link
                  href="/events"
                  className="mt-5 inline-flex h-10 items-center rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50"
                >
                  Browse all events
                </Link>
              </>
            ) : chips.length > 0 ? (
              <>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {search ? `No upcoming events match “${search}”` : "No events match these filters"}
                </h3>
                <p className="mt-1 max-w-xs text-sm text-slate-500">
                  {search ? "Check the spelling, or search for an event, venue or city." : "Try a different date, widen the price range or pick another category."}
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer"
                >
                  {search && chips.length === 1 ? "Clear search" : "Reset filters"}
                </button>
              </>
            ) : (
              <>
                <h3 className="mt-4 text-base font-semibold text-slate-900">No upcoming events right now</h3>
                <p className="mt-1 max-w-xs text-sm text-slate-500">New events are on their way. Check back soon.</p>
              </>
            )}
          </div>
        )}

        {/* Pagination */}
        {shown.length > 0 && (
          <p className="mt-8 sm:mt-10 text-center text-[11px] text-slate-400">
            {loadingMore
              ? "Loading more events…"
              : hasMore
                ? "Scroll on the events to load more"
                : shown.length === 1 ? "Showing 1 event" : `Showing all ${shown.length} events`}
          </p>
        )}

        {/* Ended events: for reference only, nothing to book */}
        {past.length > 0 && (
          <section aria-labelledby="past-events-title" className="mt-8 sm:mt-10 border-t border-slate-200 pt-6 sm:pt-8">
            <h2 id="past-events-title" className="text-lg sm:text-[23px] font-bold leading-7 tracking-[-0.01em] text-slate-900">
              Past events
            </h2>
            <div className="mt-4 sm:mt-[22px] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4 xl:gap-[21px]">
              {past.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            {earlier.hasNextPage && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  disabled={earlier.isFetchingNextPage}
                  onClick={() => earlier.fetchNextPage()}
                  className="h-10 rounded-full border border-brand-accent px-5 text-sm font-semibold text-brand-accent hover:bg-rose-50 cursor-pointer disabled:cursor-wait disabled:opacity-60"
                >
                  {earlier.isFetchingNextPage ? "Loading…" : "Show more past events"}
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Mobile / tablet filter bottom sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        label="Filters"
        className="lg:hidden"
        header={filterHeader(countActiveFilters(draft), () => setDraft(DEFAULT_FILTERS))}
        footer={
          <button
            type="button"
            onClick={() => {
              commit(draft);
              setSheetOpen(false);
            }}
            className="h-12 w-full rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] text-sm font-semibold text-white shadow-sm active:scale-[0.99] cursor-pointer"
          >
            Show events
          </button>
        }
      >
        <FilterPanel value={draft} onChange={setDraft} facets={facets} loading={meta.isPending} />
      </BottomSheet>
    </section>
  );
}

function EventCardSkeleton() {
  return (
    <div className="w-full overflow-hidden rounded-xl bg-surface outline outline-1 outline-offset-[-1px] outline-slate-200/90" aria-hidden="true">
      <Skeleton className="h-32 sm:h-44 xl:h-[180px] w-full rounded-none bg-slate-100" />
      <div className="flex flex-col gap-2 p-2.5 sm:p-4">
        <Skeleton className="h-3 w-2/5 bg-rose-100/70" />
        <Skeleton className="h-4 w-4/5 bg-slate-100" />
        <Skeleton className="h-3 w-3/5 bg-slate-100" />
        <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-2.5">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-2.5 w-8 bg-slate-100" />
            <Skeleton className="h-4 w-14 bg-slate-100" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg bg-rose-50" />
        </div>
      </div>
    </div>
  );
}

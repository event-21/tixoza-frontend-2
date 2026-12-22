"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, ChevronRight, Heart, ListFilter, MapPin } from "lucide-react";
import { formatPrice } from "@/data/events";
import { formatTime } from "@/data/eventDetails";
import { useToggleSaved } from "@/lib/attendeeQueries";
import type { SavedEvent } from "@/data/saved";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TabFade, TabIndicator, useSlidingIndicator } from "@/components/ui/SlidingTabs";

type SortId = "soonest" | "latest" | "price";

const SORTS: { id: SortId; label: string }[] = [
  { id: "soonest", label: "Date: Soonest" },
  { id: "latest", label: "Date: Latest" },
  { id: "price", label: "Price: Low to High" },
];

interface SavedFilter {
  id: string;
  label: string;
  match: (e: SavedEvent) => boolean;
}

/** "April 2026" in IST */
const monthOf = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", month: "long", year: "numeric" }).format(new Date(iso));

/** One chip per month and category actually in the list, soonest month first. */
function filtersFor(events: SavedEvent[]): SavedFilter[] {
  const byDate = [...events].sort(SORTERS.soonest);
  const months = [...new Set(byDate.map((e) => monthOf(e.startsAt)))];
  const tags = [...new Set(events.map((e) => e.tag))];
  return [
    { id: "all", label: "All", match: () => true },
    ...months.map((m) => ({ id: `month:${m}`, label: m, match: (e: SavedEvent) => monthOf(e.startsAt) === m })),
    ...tags.map((t) => ({ id: `tag:${t}`, label: t, match: (e: SavedEvent) => e.tag === t })),
  ];
}

/** " in Indore and Surat", " across 3 cities", or nothing when the API gave no city. */
function whereText(events: SavedEvent[]) {
  const cities = [...new Set(events.map((e) => e.city).filter(Boolean))];
  if (!cities.length) return "";
  return cities.length > 2 ? ` across ${cities.length} cities` : ` in ${cities.join(" and ")}`;
}

const SORTERS: Record<SortId, (a: SavedEvent, b: SavedEvent) => number> = {
  soonest: (a, b) => a.startsAt.localeCompare(b.startsAt),
  latest: (a, b) => b.startsAt.localeCompare(a.startsAt),
  price: (a, b) => a.price - b.price,
};

/** "Sat, 24 Oct 2026" in IST */
const cardDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(iso))
    .replace(/^(\w+) /, "$1, ");

function SavedCard({ event, onRemove }: { event: SavedEvent; onRemove: () => void }) {
  return (
    // Phones: image left (112px) and details right, so two or three saved events fit a screen. sm+: the tall grid card.
    <article className="group relative flex overflow-hidden rounded-xl bg-surface shadow-[0_2px_12px_rgba(15,23,42,0.07)] ring-1 ring-slate-100 sm:flex-col">
      <div className="relative min-h-[112px] w-[112px] shrink-0 self-stretch bg-slate-200 sm:h-[180px] sm:min-h-0 sm:w-auto sm:self-auto">
        <img
          src={event.image}
          alt={event.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3.5 hidden h-[22px] items-center rounded-[3px] bg-surface px-2 text-[10px] font-medium text-brand-accent sm:flex">
          {event.tag}
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${event.title} from saved events`}
          className="absolute z-[2] right-1.5 top-1.5 grid size-8 before:absolute before:-inset-1.5 before:content-[''] cursor-pointer place-items-center rounded-full bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.12)] transition hover:scale-110 active:scale-95 sm:right-3.5 sm:top-3 sm:size-9"
        >
          <Heart className="size-4 fill-brand-accent text-brand-accent sm:size-[18px]" aria-hidden="true" />
        </button>
        <span className="absolute bottom-3 left-3 hidden h-5 items-center rounded-[3px] bg-slate-800/80 dark:bg-[#1d293d]/80 px-2 text-xs text-white sm:flex">
          {event.label}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col px-3 py-2.5 sm:px-4 sm:pt-[17px] sm:pb-4">
        <p className="flex items-center gap-1.5 text-xs font-medium leading-4 text-brand-accent">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
          {cardDay(event.startsAt)} • {formatTime(event.startsAt)}
        </p>
        <h2 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-slate-900 sm:mt-[10px] sm:truncate sm:text-base sm:font-medium">
          <Link href={event.href} className="transition-colors group-hover:text-brand-accent after:absolute after:inset-0 after:z-[1]">
            {event.title}
          </Link>
        </h2>
        <p className="mt-1 flex min-w-0 items-center gap-1 text-xs leading-4 text-slate-600 sm:mt-[11px]">
          <MapPin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
          <span className="truncate">{event.venue}</span>
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2 sm:pt-[26px]">
          <div className="flex items-baseline gap-1.5 sm:block">
            <p className="text-xs leading-4 text-slate-600">{event.priceLabel}</p>
            <p className="text-sm font-bold leading-5 text-brand-accent sm:mt-1 sm:text-base">{formatPrice(event.price)}</p>
          </div>
          {/* Phones: the whole card opens the event, so the button only shows from sm up. */}
          <Link
            href={event.href}
            className="relative z-[2] hidden h-[30px] items-center gap-1 rounded-full sm:flex bg-hex-fff2f2 px-3.5 text-xs font-medium text-slate-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition hover:bg-rose-100 hover:text-brand-accent active:scale-95"
          >
            Details
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** `events[].id` is the event UUID the saved API expects. */
export function SavedEventsView({ events, userName }: { events: SavedEvent[]; userName: string }) {
  const [saved, setSaved] = useState(events);
  const toggle = useToggleSaved();
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<SortId>("soonest");
  const [removed, setRemoved] = useState<SavedEvent | null>(null);

  const filters = filtersFor(saved);
  // Removing the last event of a month takes its chip away.
  const active = filters.find((f) => f.id === filter) ?? filters[0];
  const tabList = useRef<HTMLDivElement>(null);
  const slider = useSlidingIndicator(tabList, active.id);
  const list = saved.filter(active.match).sort(SORTERS[sort]);
  const count = saved.length;

  // Optimistic: the card goes at once; a failed request puts it back.
  const remove = (event: SavedEvent) => {
    setSaved((prev) => prev.filter((e) => e.id !== event.id));
    setRemoved(event);
    toggle.mutate(
      { eventId: event.id, saved: true },
      { onError: () => setSaved((prev) => (prev.some((e) => e.id === event.id) ? prev : [...prev, event])) },
    );
  };
  const undo = () => {
    if (!removed) return;
    const restored = removed;
    setSaved((prev) => [...prev, restored]);
    setRemoved(null);
    toggle.mutate(
      { eventId: restored.id, saved: false },
      { onError: () => setSaved((prev) => prev.filter((e) => e.id !== restored.id)) },
    );
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 xl:px-[100px] pt-5 sm:pt-5 pb-12 xl:pb-[52px]">
      {/* Breadcrumb + personalisation pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="[&_a]:relative [&_a]:before:absolute [&_a]:before:-inset-x-1 [&_a]:before:-inset-y-3.5 [&_a]:before:content-[''] flex items-center gap-1.5 text-xs leading-4 text-slate-600">
          <Link href="/" className="hover:text-brand-accent">
            Home
          </Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <Link href="/account" className="hover:text-brand-accent">
            Account
          </Link>
          <ChevronRight className="size-3" aria-hidden="true" />
          <span className="font-medium text-brand-accent" aria-current="page">
            Saved Events
          </span>
        </nav>
        <p className="hidden sm:flex h-6 items-center gap-2 rounded-full bg-hex-fdecf2 px-3 text-xs font-medium text-slate-900">
          <span className="size-1.5 rounded-full bg-brand-deep dark:bg-[#421824]" aria-hidden="true" />
          Saved by {userName}
        </p>
      </div>

      {/* Heading + filters */}
      <div className="mt-2.5 flex flex-col gap-3.5 sm:mt-[12px] sm:gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="hidden items-center gap-2.5 sm:flex">
            <span className="flex h-5 items-center rounded-full bg-hex-fef0f0 px-2.5 text-xs font-medium tracking-[0.02em] text-brand-deep">
              WISHLIST
            </span>
            <span className="size-1 rounded-full bg-slate-400" aria-hidden="true" />
            <span className="text-xs font-medium text-brand-accent">
              {count} {count === 1 ? "Event" : "Events"} Bookmarked
            </span>
          </div>
          <h1 className="text-2xl font-bold leading-8 tracking-[-0.03em] text-slate-900 sm:mt-[12px] sm:text-4xl sm:leading-10">Saved Events</h1>
          <p className="mt-1 max-w-[610px] text-[13px] leading-5 text-body sm:mt-[10px] sm:text-sm">
            {count === 0
              ? "You haven't saved any events yet."
              : `You have ${count} bookmarked ${count === 1 ? "event" : "events"}${whereText(saved)}, saved to your account.`}
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 lg:mt-[39px]">
          <div
            ref={tabList}
            role="tablist"
            aria-label="Filter saved events"
            className="relative -ml-4 flex min-w-0 flex-1 gap-1 overflow-x-auto py-1 pl-4 scrollbar-none sm:ml-0 sm:flex-none sm:rounded-full sm:bg-surface sm:p-1 sm:shadow-[0_2px_10px_rgba(15,23,42,0.06)]"
          >
            <TabIndicator state={slider} className="rounded-full bg-brand-accent dark:bg-[#c73f50]" />
            {filters.map((f) => {
              const on = f.id === active.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(f.id)}
                  className={`relative z-10 h-9 sm:h-7 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors duration-200 ${
                    on
                      ? `text-white ${slider.ready ? "" : "bg-brand-accent dark:bg-[#c73f50]"}`
                      : "text-slate-600 hover:text-brand-accent max-sm:bg-surface max-sm:ring-1 max-sm:ring-slate-200"
                  }`}
                >
                  {f.id === "all" ? `All (${count})` : f.label}
                </button>
              );
            })}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              {/* Phones: icon plus a short "Sort" label at the end of the chip row; the full "Sort: ..." label from sm up. */}
              <button
                type="button"
                aria-label={`Sort: ${SORTS.find((s) => s.id === sort)?.label}`}
                className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-3 text-xs font-medium text-brand-accent shadow-[0_2px_10px_rgba(15,23,42,0.06)] ring-1 ring-slate-100 transition hover:text-brand-accent sm:px-3.5 sm:font-normal sm:text-slate-600 sm:ring-0"
              >
                <ListFilter className="size-4" aria-hidden="true" />
                <span className="sm:hidden">Sort</span>
                <span className="hidden sm:inline">Sort:</span>
                <span className="hidden font-medium text-slate-900 sm:inline">{SORTS.find((s) => s.id === sort)?.label}</span>
                <ChevronDown className="hidden size-3.5 text-slate-900 sm:block" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 rounded-xl border-slate-200 p-1 shadow-lg">
              {SORTS.map((s) => (
                <DropdownMenuItem
                  key={s.id}
                  className={`h-9 rounded-lg text-xs ${s.id === sort ? "font-semibold text-brand-accent" : ""}`}
                  onClick={() => setSort(s.id)}
                >
                  {s.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {removed && (
        <div
          role="status"
          className="mt-5 flex w-fit max-w-full items-center gap-3 rounded-full bg-slate-900 dark:bg-[#0f172b] px-4 py-2 text-xs text-white"
        >
          <span className="truncate">Removed “{removed.title}” from saved events.</span>
          <button type="button" onClick={undo} className="shrink-0 cursor-pointer font-semibold text-rose-300 dark:text-[#ffa1ad] hover:text-white">
            Undo
          </button>
        </div>
      )}

      {/* Cards */}
      {list.length > 0 ? (
        <TabFade tabKey={active.id} className="mt-4 sm:mt-[30px] grid gap-3 sm:gap-[26px] sm:grid-cols-2 xl:grid-cols-4">
          {list.map((event) => (
            <SavedCard key={event.id} event={event} onRemove={() => remove(event)} />
          ))}
        </TabFade>
      ) : (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-rose-200 bg-hex-fff8fa px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-surface shadow-sm">
            <Heart className="size-5 text-brand-accent" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">
            {count === 0 ? "No saved events yet" : "Nothing saved in this filter"}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-600">
            {count === 0
              ? "Tap the heart on any event to bookmark it here for later."
              : "Try another filter to see the rest of your wishlist."}
          </p>
          <Link
            href="/events"
            className="mt-5 flex h-10 items-center gap-1.5 rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] px-5 text-sm font-medium text-white transition hover:opacity-90"
          >
            Browse Events
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

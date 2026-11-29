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
    <article className="group relative flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_2px_12px_rgba(15,23,42,0.07)] ring-1 ring-slate-100">
      <div className="relative h-[180px] shrink-0 bg-slate-200">
        <img
          src={event.image}
          alt={event.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3.5 flex h-[22px] items-center rounded-[3px] bg-white px-2 text-[10px] font-medium text-brand-accent">
          {event.tag}
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${event.title} from saved events`}
          className="absolute z-[2] right-3.5 top-3 grid size-9 cursor-pointer place-items-center rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)] transition hover:scale-110 active:scale-95"
        >
          <Heart className="size-[18px] fill-brand-accent text-brand-accent" aria-hidden="true" />
        </button>
        <span className="absolute bottom-3 left-3 flex h-5 items-center rounded-[3px] bg-slate-800/80 px-2 text-[10px] text-white">
          {event.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-4 pt-[17px] pb-4">
        <p className="flex items-center gap-1.5 text-xs font-medium leading-4 text-brand-accent">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
          {cardDay(event.startsAt)} • {formatTime(event.startsAt)}
        </p>
        <h2 className="mt-[10px] truncate text-base font-medium leading-5 text-slate-900">
          <Link href={event.href} className="transition-colors group-hover:text-brand-accent after:absolute after:inset-0 after:z-[1]">
            {event.title}
          </Link>
        </h2>
        <p className="mt-[11px] flex min-w-0 items-center gap-1 text-xs leading-4 text-slate-600">
          <MapPin className="size-3.5 shrink-0 text-brand-accent" aria-hidden="true" />
          <span className="truncate">{event.venue}</span>
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-[26px]">
          <div>
            <p className="text-[10px] leading-3 text-slate-600">{event.priceLabel}</p>
            <p className="mt-1 text-base font-bold leading-5 text-brand-accent">{formatPrice(event.price)}</p>
          </div>
          <Link
            href={event.href}
            className="relative z-[2] flex h-[30px] items-center gap-1 rounded-full bg-[#FFF2F2] px-3.5 text-xs font-medium text-slate-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition hover:bg-rose-100 hover:text-brand-accent active:scale-95"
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
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs leading-4 text-slate-600">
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
        <p className="hidden sm:flex h-6 items-center gap-2 rounded-full bg-[#FDECF2] px-3 text-xs font-medium text-slate-900">
          <span className="size-1.5 rounded-full bg-brand-deep" aria-hidden="true" />
          Saved by {userName}
        </p>
      </div>

      {/* Heading + filters */}
      <div className="mt-[12px] flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-5 items-center rounded-full bg-[#FEF0F0] px-2.5 text-xs font-medium tracking-[0.02em] text-brand-deep">
              WISHLIST
            </span>
            <span className="size-1 rounded-full bg-slate-400" aria-hidden="true" />
            <span className="text-xs font-medium text-brand-accent">
              {count} {count === 1 ? "Event" : "Events"} Bookmarked
            </span>
          </div>
          <h1 className="mt-[12px] text-[30px] sm:text-4xl font-bold leading-10 tracking-[-0.03em] text-slate-900">Saved Events</h1>
          <p className="mt-[10px] max-w-[610px] text-sm leading-5 text-[#6C6C6C]">
            {count === 0
              ? "You haven't saved any events yet."
              : `You have ${count} bookmarked ${count === 1 ? "event" : "events"}${whereText(saved)}, saved to your account.`}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:mt-[39px]">
          <div
            ref={tabList}
            role="tablist"
            aria-label="Filter saved events"
            className="relative -mx-4 flex gap-1 overflow-x-auto px-4 py-1 scrollbar-none sm:mx-0 sm:rounded-full sm:bg-white sm:p-1 sm:shadow-[0_2px_10px_rgba(15,23,42,0.06)]"
          >
            <TabIndicator state={slider} className="rounded-full bg-brand-accent" />
            {filters.map((f) => {
              const on = f.id === active.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(f.id)}
                  className={`relative z-10 h-7 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors duration-200 ${
                    on
                      ? `text-white ${slider.ready ? "" : "bg-brand-accent"}`
                      : "text-slate-600 hover:text-brand-accent max-sm:bg-white max-sm:ring-1 max-sm:ring-slate-200"
                  }`}
                >
                  {f.id === "all" ? `All (${count})` : f.label}
                </button>
              );
            })}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex h-9 w-fit shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3.5 text-xs text-slate-600 shadow-[0_2px_10px_rgba(15,23,42,0.06)] ring-1 ring-slate-100 transition hover:text-brand-accent sm:ring-0"
              >
                <ListFilter className="size-4" aria-hidden="true" />
                Sort:
                <span className="font-medium text-slate-900">{SORTS.find((s) => s.id === sort)?.label}</span>
                <ChevronDown className="size-3.5 text-slate-900" aria-hidden="true" />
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
          className="mt-5 flex w-fit max-w-full items-center gap-3 rounded-full bg-slate-900 px-4 py-2 text-xs text-white"
        >
          <span className="truncate">Removed “{removed.title}” from saved events.</span>
          <button type="button" onClick={undo} className="shrink-0 cursor-pointer font-semibold text-rose-300 hover:text-white">
            Undo
          </button>
        </div>
      )}

      {/* Cards */}
      {list.length > 0 ? (
        <TabFade tabKey={active.id} className="mt-6 sm:mt-[30px] grid gap-[26px] sm:grid-cols-2 xl:grid-cols-4">
          {list.map((event) => (
            <SavedCard key={event.id} event={event} onRemove={() => remove(event)} />
          ))}
        </TabFade>
      ) : (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-rose-200 bg-[#FFF8FA] px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-white shadow-sm">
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
            className="mt-5 flex h-10 items-center gap-1.5 rounded-full bg-[linear-gradient(97deg,#421824_0%,#C73F50_100%)] px-5 text-sm font-medium text-white transition hover:opacity-90"
          >
            Browse Events
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

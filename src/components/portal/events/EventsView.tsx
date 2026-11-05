"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChangeStatusModal, CancelEventModal } from "@/components/portal/modals/EventModals";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Archive,
  Ban,
  BadgeCheck,
  CalendarCheck,
  CalendarX2,
  ChevronDown,
  ChevronRight,
  Download,
  Drama,
  FilePenLine,
  Gavel,
  Palette,
  Plus,
  RotateCw,
  Search,
  SquareTerminal,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  CANCEL_PREVIEW,
  CATALOG_EVENTS,
  EVENT_KPIS,
  type CatalogEvent,
  type CatalogStatus,
  type EventCategory,
  type EventThumb,
} from "@/data/organizerEvents";
import { ORGANIZER_EVENT_REVIEW, ORGANIZER_FINANCE, ORGANIZER_NEW_EVENT } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const GREY = "text-[#6C6C6C]";
const SUB = "text-[#5B4B4F]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl border border-[#E7E7EA] bg-white";
const OUTLINE_BTN = "flex items-center justify-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white text-xs font-medium text-[#6C6C6C] hover:bg-zinc-50 cursor-pointer";
const COLS = "xl:grid-cols-[40px_minmax(0,261fr)_minmax(0,166fr)_minmax(0,131fr)_minmax(0,154fr)_minmax(0,154fr)_minmax(0,154fr)_78px_64px]";
const WINE = "#6B0F2A";
// Thousands grouping as in the design (28,450), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");

const CATEGORIES: EventCategory[] = ["Cultural & Folk", "Music Concert", "EDM Festival", "Standup Comedy", "Food & Drink", "Sports", "Tech Conference"];
const CITIES = ["Ahmedabad", "Gandhinagar", "Mumbai", "Vadodara"];
const STATUS_LABEL: Record<CatalogStatus, string> = { published: "Published", draft: "Draft Stage", suspended: "Suspended", cancelled: "Cancelled" };

const DEFAULTS = { search: "", category: "all", status: "all", year: "all", city: "all" };
type Filters = typeof DEFAULTS;

/** The design opens with two rows picked, which shows the batch bar. */
const INITIAL_SELECTION = [CATALOG_EVENTS[0]!.id, CATALOG_EVENTS[1]!.id];

const THUMB_ICON: Record<EventThumb, React.ElementType> = { comedy: Drama, tech: SquareTerminal, art: Palette };

const STATUS_PILL: Record<CatalogStatus, string> = {
  published: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-800",
  suspended: "bg-amber-50 text-amber-800",
  cancelled: "bg-rose-50 text-rose-700",
};
const STATUS_DOT: Record<CatalogStatus, string> = { published: "bg-emerald-600", draft: "bg-amber-500", suspended: "bg-amber-600", cancelled: "bg-rose-600" };
const ACTION_LABEL: Record<CatalogStatus, string> = { published: "Manage", draft: "Review", suspended: "Manage", cancelled: "Refunds" };

function Kpi({ label, value, icon: Icon, iconCls, children }: { label: string; value: number; icon: React.ElementType; iconCls: string; children: React.ReactNode }) {
  return (
    <div className={`${CARD} relative px-4 pb-3.5 pt-[25px]`}>
      <span className={`absolute right-4 top-4 grid size-8 place-items-center rounded-lg ${iconCls}`}>
        <Icon className="size-4" />
      </span>
      <div className={`pr-10 text-xs font-medium uppercase leading-4 tracking-[0.06em] ${GREY}`}>{label}</div>
      <div className={`mt-[17px] text-2xl font-bold leading-8 ${NAVY}`}>{fmt(value)}</div>
      <div className={`mt-[4px] flex items-center gap-1.5 text-xs leading-4 ${GREY}`}>{children}</div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <span className={`relative flex h-[34px] items-center rounded-lg border border-[#E4E4E7] bg-white text-xs ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`size-full appearance-none rounded-lg bg-transparent pl-3 pr-6 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-[#6C6C6C]" />
    </span>
  );
}

function Chip({ label, onRemove, accent }: { label: string; onRemove: () => void; accent?: boolean }) {
  return (
    <span className={`flex h-[22px] items-center gap-1 rounded-full px-2.5 text-xs font-medium ${accent ? "bg-[#FFDADC] text-[#8A1C32]" : `bg-zinc-100 ${NAVY}`}`}>
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remove filter ${label}`} className="cursor-pointer">
        <X className="size-3" />
      </button>
    </span>
  );
}

function EventThumbnail({ event }: { event: CatalogEvent }) {
  if (event.status === "cancelled") {
    return (
      <span className="grid size-11 shrink-0 place-items-center rounded-md border border-[#FFD1D9] bg-[#FFE9EC] text-[#D1495B]">
        <Ban className="size-5" />
      </span>
    );
  }
  if (event.image) return <img src={event.image} alt="" className="size-11 shrink-0 rounded-md object-cover" />;
  const Icon = THUMB_ICON[event.thumb!];
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-md border border-[#E4E4E7] bg-zinc-50 text-[#3F3F46]">
      <Icon className="size-[18px]" />
    </span>
  );
}

function TicketsCell({ event }: { event: CatalogEvent }) {
  const pct = (event.sold / event.capacity) * 100;
  const cancelled = event.status === "cancelled";
  const staged = event.status === "draft" && event.sold === 0;
  return (
    <div className="xl:pr-6">
      <div className="flex items-center justify-between gap-2 text-xs leading-[18px]">
        {cancelled ? (
          <span className="font-medium text-rose-600">Ref: {fmt(event.refunded ?? 0)}</span>
        ) : (
          <span className={staged ? GREY : `font-semibold ${NAVY}`}>
            {fmt(event.sold)} / {fmt(event.capacity)}
          </span>
        )}
        <span className={`font-semibold ${cancelled ? "text-rose-600" : staged ? "text-amber-700" : "text-[#93243A]"}`}>
          {cancelled ? "100%" : staged ? "Staged" : `${pct.toFixed(1)}%`}
        </span>
      </div>
      <div className="mt-[3px] h-[5px] overflow-hidden rounded-full bg-zinc-100" role="presentation">
        <div className={`h-full rounded-full ${cancelled ? "bg-rose-500" : ""}`} style={{ width: `${pct}%`, ...(cancelled ? {} : { backgroundColor: WINE }) }} />
      </div>
    </div>
  );
}

function PageButton({ children, active, disabled, onClick }: { children: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? "page" : undefined}
      className={`flex h-[26px] min-w-7 items-center justify-center gap-0.5 rounded px-2 text-xs font-medium ${
        active ? "bg-[#7A1230] font-semibold text-white" : `border border-[#E4E4E7] bg-white ${disabled ? "text-zinc-400" : `${NAVY} hover:bg-zinc-50 cursor-pointer`}`
      }`}
    >
      {children}
    </button>
  );
}

export function EventsView() {
  const events = usePortalStore((s) => s.events);
  const archived = usePortalStore((s) => s.archivedEvents);
  const [showArchived, setShowArchived] = useState(false);
  const [modal, setModal] = useState<{ type: "status" } | { type: "export"; list: CatalogEvent[] } | { type: "cancel"; event: CatalogEvent } | null>(null);
  const [filters, setFilters] = useState(DEFAULTS);
  const [selected, setSelected] = useState<Set<string>>(new Set(INITIAL_SELECTION));
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [showCancelPreview, setShowCancelPreview] = useState(true);
  const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return (showArchived ? archived : events).filter(
      (e) =>
        (filters.category === "all" || e.category === filters.category) &&
        (filters.status === "all" || e.status === filters.status) &&
        (filters.year === "all" || String(e.year) === filters.year) &&
        (filters.city === "all" || e.city === filters.city) &&
        (!q || [e.name, e.id, e.organizer].some((v) => v.toLowerCase().includes(q))),
    );
  }, [filters, events, archived, showArchived]);

  const chips = [
    filters.search.trim() && { key: "search" as const, label: `Query: “${filters.search.trim()}”`, accent: true },
    filters.category !== "all" && { key: "category" as const, label: `Category: ${filters.category}` },
    filters.status !== "all" && { key: "status" as const, label: `Status: ${STATUS_LABEL[filters.status as CatalogStatus]}` },
    filters.year !== "all" && { key: "year" as const, label: `Date: ${filters.year}` },
    filters.city !== "all" && { key: "city" as const, label: `City: ${filters.city}` },
  ].filter((c) => !!c);

  // Unfiltered, the eight rows stand for the whole sample total; a filter can only search those eight.
  const total = chips.length || showArchived ? rows.length : EVENT_KPIS.total + events.length - CATALOG_EVENTS.length;
  const pages = chips.length || showArchived ? 1 : Math.ceil(total / rowsPerPage);
  const pickedRows = events.filter((e) => selected.has(e.id));
  const allSelected = rows.length > 0 && rows.every((e) => selected.has(e.id));

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((e) => e.id)));
  const samplePage = () => toast("Only page 1 has sample data", { description: "The other pages load once the admin APIs are connected." });
  const archiveSelected = () => {
    const ids = pickedRows.map((e) => e.id);
    portalActions.archiveEvents(ids);
    setSelected(new Set());
    toast.success(`${ids.length} ${ids.length === 1 ? "event" : "events"} archived`);
  };

  return (
    <div className="min-h-[calc(100vh-116px)] bg-white px-4 pb-8 pt-6 font-['Roboto',sans-serif] sm:px-6 lg:pb-0">
      {/* Header */}
      <nav aria-label="Breadcrumb" className={`flex items-center gap-1 text-xs leading-4 ${SUB}`}>
        Platform
        <ChevronRight className="size-3" />
        Events
        <ChevronRight className="size-3" />
        <span className={`font-semibold ${NAVY}`}>Event Management</span>
      </nav>
      <section className="mt-[25px] flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-black">Event Management</h1>
            <span className={`flex h-[22px] items-center gap-1.5 rounded-full border border-[#E4E4E7] px-2.5 text-xs font-medium ${SUB}`}>
              <span className="size-2 rounded-full bg-emerald-600" />
              Live Catalog Sync Active • 3 mins ago
            </span>
          </div>
          <p className={`mt-[5px] text-sm leading-5 ${SUB}`}>Manage, monitor, and maintain live and staged events across all active regional tiers.</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button type="button" onClick={() => setModal({ type: "export", list: rows })} className={`${OUTLINE_BTN} h-[34px] px-3.5`}>
            <Download className="size-3.5" /> Export CSV
          </button>
          <Link href={ORGANIZER_NEW_EVENT} className="flex h-8 items-center gap-1.5 rounded-md bg-brand-accent px-3 text-xs font-semibold text-white hover:bg-[#b23546]">
            <Plus className="size-4" /> Create Event
          </Link>
        </div>
      </section>

      {/* Catalog tabs */}
      <div className="mt-6 flex flex-wrap gap-[9px]">
        <button type="button" onClick={() => setShowArchived(false)} aria-pressed={!showArchived} className={`flex h-[30px] items-center gap-2.5 rounded-md px-4 text-xs font-semibold cursor-pointer ${showArchived ? "border border-[#E4E4E7] bg-white text-[#6C6C6C]" : "bg-brand-accent text-white"}`}>
          Catalog: {fmt(EVENT_KPIS.total)} Events
          <span className={`size-1.5 rounded-full ${showArchived ? "bg-brand-accent" : "bg-white"}`} />
        </button>
        <Link href={ORGANIZER_EVENT_REVIEW} className={`${OUTLINE_BTN} h-[30px] px-3.5`}>
          Review &amp; Approval
          <span className="ml-1 rounded-full bg-[#FFDADC] px-1.5 text-[11px] font-semibold leading-4 text-[#8A1C32]">{EVENT_KPIS.pendingReview}</span>
        </Link>
        <button type="button" onClick={() => setShowArchived(true)} aria-pressed={showArchived} className={`${OUTLINE_BTN} h-[30px] px-4 ${showArchived ? "border-brand-accent text-brand-accent" : ""}`}>
          Archived &amp; Purged{archived.length > 0 && ` (${archived.length})`}
        </button>
      </div>

      {/* KPIs */}
      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Event metrics">
        <Kpi label="Total Events" value={EVENT_KPIS.total} icon={CalendarCheck} iconCls="bg-[#F6E6EA] text-[#6B0F2A]">
          <span className="flex items-center font-semibold text-emerald-700">
            <ArrowUp className="size-3.5" />+{EVENT_KPIS.liveDelta}
          </span>
          across {EVENT_KPIS.hubs} urban hubs
        </Kpi>
        <Kpi label="Published" value={EVENT_KPIS.published} icon={BadgeCheck} iconCls="bg-emerald-50 text-emerald-700">
          <span className="size-2 rounded-full bg-emerald-600" />
          {EVENT_KPIS.publishedPercent}% active catalog coverage
        </Kpi>
        <Kpi label="Draft & Staging" value={EVENT_KPIS.draft} icon={FilePenLine} iconCls="bg-amber-50 text-amber-700">
          <span className="size-2 rounded-full bg-amber-500" />
          {EVENT_KPIS.draftPercent}% in organizer staging
        </Kpi>
        <Kpi label="Cancelled / Suspended" value={EVENT_KPIS.cancelled} icon={CalendarX2} iconCls="bg-rose-50 text-rose-600">
          <span className="size-2 rounded-full bg-rose-500" />
          {EVENT_KPIS.cancelledPercent}% fully refunded roster
        </Kpi>
      </section>

      {/* Filters */}
      <section className={`${CARD} mt-6 px-4 pb-3.5 pt-[17px]`} aria-label="Filter events">
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
          <label className="flex h-[38px] w-full items-center gap-2.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 xl:w-[482px] xl:shrink-0 xl:mr-[3px]">
            <Search className="size-4 shrink-0 text-[#6C6C6C]" />
            <span className="sr-only">Search events</span>
            <input
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
              placeholder="Search by event, event ID, or organizer..."
              className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#6C6C6C] ${NAVY}`}
            />
            {filters.search && (
              <button type="button" onClick={() => set("search", "")} aria-label="Clear search" className="text-[#6C6C6C] cursor-pointer">
                <X className="size-4" />
              </button>
            )}
          </label>
          <FilterSelect
            label="Category"
            value={filters.category}
            onChange={(v) => set("category", v)}
            className="min-w-[140px] flex-1 xl:w-[178px] xl:min-w-0 xl:flex-none"
            options={[{ value: "all", label: "All Categories" }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]}
          />
          <FilterSelect
            label="Status"
            value={filters.status}
            onChange={(v) => set("status", v)}
            className="min-w-[140px] flex-1 xl:w-[152px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Status: All Statuses" },
              ...(Object.keys(STATUS_LABEL) as CatalogStatus[]).map((s) => ({ value: s, label: `Status: ${STATUS_LABEL[s]}` })),
            ]}
          />
          <FilterSelect
            label="Date"
            value={filters.year}
            onChange={(v) => set("year", v)}
            className="min-w-[140px] flex-1 xl:w-[148px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Date: All Upcoming" },
              { value: "2026", label: "Date: 2026" },
              { value: "2027", label: "Date: 2027" },
            ]}
          />
          <FilterSelect
            label="City"
            value={filters.city}
            onChange={(v) => set("city", v)}
            className="min-w-[120px] flex-1 xl:w-[124px] xl:min-w-0 xl:flex-none"
            options={[{ value: "all", label: "City: All Cities" }, ...CITIES.map((c) => ({ value: c, label: `City: ${c}` }))]}
          />
          <button type="button" onClick={() => setFilters(DEFAULTS)} className="flex h-[34px] items-center gap-1 px-3 text-xs font-semibold text-[#7A1230] hover:underline cursor-pointer xl:ml-1">
            <RotateCw className="size-3.5" /> Reset
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-zinc-100 pt-[7px] xl:h-[30px]">
          <span className={`text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY}`}>Active Filters:</span>
          {chips.length ? (
            <>
              {chips.map((c) => (
                <Chip key={c.key} label={c.label} accent={"accent" in c} onRemove={() => set(c.key, DEFAULTS[c.key])} />
              ))}
              <button type="button" onClick={() => setFilters(DEFAULTS)} className="text-xs font-medium text-[#7A1230] underline cursor-pointer">
                Clear all
              </button>
            </>
          ) : (
            <span className={`text-xs ${GREY}`}>None</span>
          )}
          <p className={`ml-auto text-xs ${GREY}`} aria-live="polite">
            Showing <b className={`font-semibold ${NAVY}`}>{rows.length ? `1–${rows.length}` : "0"}</b> of <b className={`font-semibold ${NAVY}`}>{fmt(total)}</b> events
          </p>
        </div>
      </section>

      {/* Batch bar */}
      {selected.size > 0 && (
        <section aria-label="Batch actions" className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#283044] px-4 py-2.5 shadow-[0_3px_8px_rgba(19,27,46,0.18)] xl:h-[46px] xl:py-0">
          <span className="grid size-5 place-items-center rounded-full bg-[#6B0F2A] text-[11px] font-semibold text-white">{selected.size}</span>
          <span className="text-xs font-semibold text-white">Events Selected</span>
          <span className="hidden text-xs text-zinc-400 sm:inline">| Apply batch status, tier routing, or manifest export</span>
          <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
            <button type="button" onClick={() => setModal({ type: "status" })} className="flex h-[26px] items-center gap-1 rounded bg-[#3A4256] px-2.5 text-xs font-medium text-white hover:bg-[#465069] cursor-pointer">
              <ArrowLeftRight className="size-3.5" /> Change Status
            </button>
            <button type="button" onClick={() => setModal({ type: "export", list: pickedRows })} className="flex h-[26px] items-center gap-1 rounded bg-[#3A4256] px-2.5 text-xs font-medium text-white hover:bg-[#465069] cursor-pointer">
              <Download className="size-3.5" /> Export Selected
            </button>
            <button type="button" onClick={archiveSelected} className="flex h-[26px] items-center gap-1 rounded bg-[#BA1A1A] px-2.5 text-xs font-medium text-white hover:bg-[#A11414] cursor-pointer">
              <Archive className="size-3.5" /> Archive
            </button>
            <button type="button" onClick={() => setSelected(new Set())} aria-label="Clear selection" className="ml-1 text-zinc-300 hover:text-white cursor-pointer">
              <X className="size-4" />
            </button>
          </div>
        </section>
      )}

      {/* Table */}
      <section className={`${CARD} mt-6 overflow-hidden`} aria-label="Events">
        <div className={`hidden h-[46px] items-center border-b-2 border-[#EEEEF0] bg-[#FAFAFA] pl-4 pr-3 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
          <input type="checkbox" aria-label="Select all events" checked={allSelected} onChange={toggleAll} className="size-4 accent-brand-accent" />
          <span>Event &amp; Venue Details</span>
          <span>Organizer</span>
          <span>Category</span>
          <span>Event Date</span>
          <span>City / Venue</span>
          <span>Tickets Sold</span>
          <span>Status</span>
          <span className="pr-1 text-right">Actions</span>
        </div>
        <ul>
          {rows.map((e) => {
            const cancelled = e.status === "cancelled";
            const isSelected = selected.has(e.id);
            return (
              <li
                key={e.id}
                className={`grid grid-cols-[28px_1fr] items-center gap-x-2 gap-y-3 border-b-2 border-[#EEEEF0] px-4 py-3 last:border-b-0 xl:gap-0 xl:py-[13.5px] xl:pl-4 xl:pr-3 ${COLS} ${
                  isSelected ? "bg-[#FFF7F8]" : cancelled ? "bg-[#FFFCFC]" : ""
                }`}
              >
                <input type="checkbox" aria-label={`Select ${e.name}`} checked={isSelected} onChange={() => toggle(e.id)} className="size-4 accent-brand-accent" />
                <div className="flex min-w-0 items-center gap-2.5 xl:pr-6">
                  <EventThumbnail event={e} />
                  <div className="min-w-0">
                    <div title={e.name} className={`truncate text-sm font-semibold leading-5 ${cancelled ? "text-zinc-500 line-through" : NAVY}`}>
                      {e.name}
                    </div>
                    <div className="mt-px flex items-center gap-1 text-xs leading-[18px]">
                      <span className="shrink-0 rounded border border-[#E4E4E7] bg-zinc-100 px-1 font-['Roboto_Mono',monospace] text-[10px] font-semibold leading-4 text-[#52525B]">{e.id}</span>
                      <span className={GREY}>•</span>
                      <span className={`truncate ${cancelled ? "font-medium text-rose-600" : GREY}`}>{e.tagline}</span>
                    </div>
                  </div>
                </div>
                <div className="col-span-2 grid grid-cols-2 items-start gap-x-4 gap-y-3 pl-9 sm:grid-cols-4 xl:contents">
                  <div className="min-w-0 xl:pr-3">
                    <div className={`flex items-center gap-1 text-[13px] font-semibold leading-[18px] ${NAVY}`}>
                      <span title={e.organizer} className="truncate">
                        {e.organizer}
                      </span>
                      {!cancelled && <BadgeCheck className="size-3.5 shrink-0 text-[#6B0F2A]" />}
                    </div>
                    <div className={`text-xs leading-4 ${GREY}`}>{e.organizerNote}</div>
                  </div>
                  <span className={`flex h-[22px] w-fit items-center whitespace-nowrap rounded-full px-2 text-xs font-semibold ${e.category === "Cultural & Folk" ? "bg-[#FFDADC] text-[#8A1C32]" : `bg-zinc-100 ${NAVY}`}`}>
                    {e.category}
                  </span>
                  <div>
                    <div className={`text-[13px] font-medium leading-[18px] ${cancelled ? GREY : NAVY}`}>{e.date}</div>
                    <div className={`text-xs leading-4 ${cancelled ? "text-zinc-400" : GREY}`}>{e.dateNote}</div>
                  </div>
                  <div className="xl:pr-7">
                    <div className={`text-[13px] font-medium leading-4 ${cancelled ? GREY : NAVY}`}>{e.venue}</div>
                    <div className={`text-xs leading-4 ${cancelled ? "text-zinc-400" : GREY}`}>{e.location}</div>
                  </div>
                  <TicketsCell event={e} />
                  <span className={`flex h-[21px] w-fit items-center gap-1 whitespace-nowrap rounded-full px-1.5 text-xs font-semibold ${STATUS_PILL[e.status]}`}>
                    <span className={`size-1.5 rounded-full ${STATUS_DOT[e.status]}`} />
                    {STATUS_LABEL[e.status]}
                  </span>
                  <span className="flex items-center gap-0.5 xl:-mr-3 xl:justify-self-end">
                    <Link href={e.status === "cancelled" ? ORGANIZER_FINANCE : `${ORGANIZER_EVENT_REVIEW}/${e.id}`} className={`relative grid h-6 w-fit place-items-center rounded bg-zinc-100 px-2.5 text-xs font-semibold hover:bg-zinc-200 ${NAVY}`}>
                      {ACTION_LABEL[e.status]}
                    </Link>
                    {e.status !== "cancelled" && !showArchived && <RowMenu label={`More actions for ${e.name}`} className="h-6 w-3" items={[{ label: "Cancel Event", danger: true, onSelect: () => setModal({ type: "cancel", event: e }) }]} />}
                  </span>
                </div>
              </li>
            );
          })}
          {!rows.length && (
            <li className="px-4 py-14 text-center">
              <p className={`text-sm font-medium ${NAVY}`}>No events match these filters</p>
              <button type="button" onClick={() => setFilters(DEFAULTS)} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                Reset filters
              </button>
            </li>
          )}
        </ul>

        <div className="flex flex-col gap-3 border-t border-[#E6E6E9] bg-[#FAFAFA] px-4 py-3 lg:h-[52px] lg:flex-row lg:items-center lg:justify-between lg:py-0">
          <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-xs ${GREY}`}>
            <span>
              Showing <b className={`font-semibold ${NAVY}`}>{rows.length ? 1 : 0}</b> to <b className={`font-semibold ${NAVY}`}>{rows.length}</b> of{" "}
              <b className={`font-semibold ${NAVY}`}>{fmt(total)}</b> entries
            </span>
            <label className="flex items-center gap-1.5">
              Rows:
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                className={`h-[22px] w-[89px] appearance-none rounded border border-[#E4E4E7] bg-white pl-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </label>
          </div>
          <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
            <PageButton disabled>
              <ArrowLeft className="size-3" /> Previous
            </PageButton>
            <PageButton active>1</PageButton>
            {pages > 1 && (
              <>
                <PageButton onClick={samplePage}>2</PageButton>
                <PageButton onClick={samplePage}>3</PageButton>
                <span className={`text-xs ${GREY}`} aria-hidden>
                  ...
                </span>
                <PageButton onClick={samplePage}>{fmt(pages)}</PageButton>
              </>
            )}
            <PageButton disabled={pages === 1} onClick={samplePage}>
              Next <ArrowRight className="size-3" />
            </PageButton>
          </nav>
        </div>
      </section>

      {/* Registry strip */}
      <section className={`${CARD} mt-[25px] flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs xl:h-[42px] xl:py-0 ${GREY}`}>
        <p className="flex items-center gap-2">
          <BadgeCheck className="size-4 shrink-0 text-[#6B0F2A]" />
          <span>
            Tamper-evident Super Admin Event Registry • Logged under Tenant ID: <b className="font-semibold text-[#3F3F46]">IN-MUM-PRD-01</b>
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-600" />
            Payment Gateway Sync: Active
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-600" />
            Seat Inventory Redis: Healthy (0.4ms)
          </span>
        </p>
      </section>

      {/* Cancellation preview */}
      {showCancelPreview && (
        <section className={`${CARD} mt-[25px] flex flex-col gap-4 px-6 py-6 lg:flex-row lg:items-start lg:justify-between`} aria-label="Cancel event preview">
          <div className="flex min-w-0 flex-1 gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#FFDADC] text-[#BA1A1A]">
              <TriangleAlert className="size-[22px]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={`text-base font-semibold leading-6 ${NAVY}`}>Action Dialog Preview: Cancel Event Directive</h2>
                <span className="rounded bg-[#FFDADC] px-2 text-[11px] font-semibold leading-5 text-[#BA1A1A]">Consequential Action</span>
              </div>
              <p className={`mt-1.5 max-w-[640px] text-xs leading-[19px] ${SUB}`}>
                Canceling an event immediately suspends public checkout, invalidates unscanned QR access tokens, and initiates an automatic full refund pipeline to the original
                payment methods across all {fmt(CANCEL_PREVIEW.ticketHolders)} ticket holders.
              </p>
              <dl className={`mt-3 max-w-[672px] rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs leading-5 ${NAVY}`}>
                <div>
                  <dt className="inline font-semibold">Target Event: </dt>
                  <dd className="inline">{CANCEL_PREVIEW.target}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Organizer: </dt>
                  <dd className="inline">{CANCEL_PREVIEW.organizer}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Escrow Liability: </dt>
                  <dd className="inline">{CANCEL_PREVIEW.escrow}</dd>
                </div>
              </dl>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" onClick={() => setShowCancelPreview(false)} className={`h-8 rounded-lg border border-[#E4E4E7] bg-zinc-100 px-4 text-xs font-semibold hover:bg-zinc-200 cursor-pointer ${NAVY}`}>
              Keep Event Live
            </button>
            <button type="button" onClick={() => setModal({ type: "cancel", event: events.find((e) => e.id === "EVT-74192") ?? events[0]! })} className="flex h-8 items-center gap-1.5 rounded-lg bg-[#BA1A1A] px-4 text-xs font-semibold text-white hover:bg-[#A11414] cursor-pointer">
              <Gavel className="size-3.5" /> Authorize Cancellation
            </button>
          </div>
        </section>
      )}

      {modal?.type === "status" && <ChangeStatusModal ids={pickedRows.map((e) => e.id)} onClose={() => setModal(null)} onDone={() => setSelected(new Set())} />}
      {modal?.type === "cancel" && <CancelEventModal event={modal.event} onClose={() => setModal(null)} />}
      {modal?.type === "export" && (
        <ExportDataModal
          filename="tixoza-events-sample.csv"
          total={modal.list === rows ? total : modal.list.length}
          onClose={() => setModal(null)}
          rows={[
            ["Event ID", "Name", "Organizer", "Category", "Date", "Venue", "Location", "Sold", "Capacity", "Status"],
            ...modal.list.map((e) => [e.id, e.name, e.organizer, e.category, e.date, e.venue, e.location, e.sold, e.capacity, STATUS_LABEL[e.status]]),
          ]}
        />
      )}

      <div className="-mx-4 mt-[83px] hidden h-[33px] border-t-2 border-[#F1F1F3] sm:-mx-6 lg:block" aria-hidden />
    </div>
  );
}

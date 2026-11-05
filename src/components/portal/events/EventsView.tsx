"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CancelEventModal, ChangeStatusModal, ConfirmModal } from "@/components/portal/modals/EventModals";
import { BACKEND_PENDING, DataState } from "@/components/portal/ui/DataState";
import { RowMenu, type RowMenuItem } from "@/components/portal/ui/RowMenu";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Archive,
  Ban,
  BadgeCheck,
  CalendarCheck,
  CalendarX2,
  ChevronDown,
  ChevronRight,
  Download,
  FilePenLine,
  Plus,
  RotateCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { downloadCsv } from "@/lib/csv";
import { ORGANIZER_EVENT_REVIEW, ORGANIZER_NEW_EVENT, organizerEventManage } from "@/lib/organizer";
import { count, EVENT_STATUSES, PENDING_STATUS, statusMeta, type EventRow } from "@/lib/portal/eventsAdapters";
import { reportBulk, useAdminFilteredEvents, useChangeEventStatus, useDeleteEvents, useEventRows, useEventsMeta, useMyOrganizer } from "@/lib/portal/eventsQueries";
import { plural } from "@/lib/portal/moneyAdapters";
import { usePortalRole } from "@/lib/session";

const GREY = "text-[#6C6C6C]";
const SUB = "text-[#5B4B4F]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl border border-[#E7E7EA] bg-white";
const OUTLINE_BTN = "flex items-center justify-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white text-xs font-medium text-[#6C6C6C] hover:bg-zinc-50 cursor-pointer";
// Columns start at lg, not at the design's xl: desktop windows between the two have to line up with the header too.
const COLS = "lg:grid-cols-[32px_minmax(0,215fr)_minmax(0,120fr)_minmax(0,120fr)_minmax(0,100fr)_minmax(0,130fr)_minmax(0,120fr)_116px_64px] xl:grid-cols-[40px_minmax(0,261fr)_minmax(0,166fr)_minmax(0,131fr)_minmax(0,154fr)_minmax(0,154fr)_minmax(0,110fr)_116px_64px]";
const WINE = "#6B0F2A";
// Thousands grouping as in the design (28,450), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");
const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "0%");
const unique = (values: (string | number | null)[]) => [...new Set(values.filter((v) => v !== null && v !== "").map(String))];

const DEFAULTS = { search: "", category: "all", status: "all", year: "all", city: "all" };
type Filters = typeof DEFAULTS;

const isCancelled = (e: EventRow) => e.status === "cancelled";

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

function EventThumbnail({ event }: { event: EventRow }) {
  if (isCancelled(event)) {
    return (
      <span className="grid size-11 shrink-0 place-items-center rounded-md border border-[#FFD1D9] bg-[#FFE9EC] text-[#D1495B]">
        <Ban className="size-5" />
      </span>
    );
  }
  if (event.image) return <img src={event.image} alt="" className="size-11 shrink-0 rounded-md object-cover" />;
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-md border border-[#E4E4E7] bg-zinc-50 text-[#3F3F46]">
      <CalendarCheck className="size-[18px]" />
    </span>
  );
}

/** The column headers take over from lg up. */
function CellLabel({ children }: { children: React.ReactNode }) {
  return <span className={`mb-0.5 block text-[10px] font-semibold uppercase tracking-[0.06em] lg:hidden ${GREY}`}>{children}</span>;
}

function TicketsCell({ event }: { event: EventRow }) {
  if (event.sold === null || event.capacity === null) {
    return (
      <div className="lg:pr-3 xl:pr-6">
        <CellLabel>Tickets Sold</CellLabel>
        <span className={`text-xs leading-[18px] ${GREY}`}>{event.sold !== null ? `${fmt(event.sold)} sold` : event.capacity !== null ? `${fmt(event.capacity)} capacity` : "Capacity not set"}</span>
      </div>
    );
  }
  const pct = event.capacity ? Math.min((event.sold / event.capacity) * 100, 100) : 0;
  return (
    <div className="lg:pr-3 xl:pr-6">
      <CellLabel>Tickets Sold</CellLabel>
      <div className="flex items-center justify-between gap-2 text-xs leading-[18px]">
        <span className={`font-semibold ${NAVY}`}>
          {fmt(event.sold)} / {count(event.capacity)}
        </span>
        <span className="font-semibold text-[#93243A]">{pct.toFixed(1)}%</span>
      </div>
      <div className="mt-[3px] h-[5px] overflow-hidden rounded-full bg-zinc-100" role="presentation">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: WINE }} />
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

type ModalState = { type: "status"; rows: EventRow[] } | { type: "cancel"; event: EventRow } | { type: "delete"; rows: EventRow[] } | null;

const named = (list: EventRow[]) => list.map((e) => ({ id: e.id, name: e.name }));

export function EventsView() {
  const role = usePortalRole();
  const admin = role === "admin";
  const catalog = useEventRows();
  const meta = useEventsMeta();
  // Organizers' rows don't name the organizer: every one of them is theirs.
  const myName = useMyOrganizer().data?.organization_name;
  const organizerOf = (e: EventRow) => (e.organizer !== "—" ? e.organizer : myName || "Unknown organizer");
  const [modal, setModal] = useState<ModalState>(null);
  const [filters, setFilters] = useState(DEFAULTS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const remove = useDeleteEvents();
  const change = useChangeEventStatus();
  const set = (key: keyof Filters, value: string) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  };
  const reset = () => {
    setPage(1);
    setFilters(DEFAULTS);
  };

  const serverFilters = admin ? { category: filters.category === "all" ? undefined : filters.category, city: filters.city === "all" ? undefined : filters.city } : {};
  const filteredOnServer = useAdminFilteredEvents(serverFilters);
  const active = serverFilters.category || serverFilters.city ? filteredOnServer : catalog;

  const all = useMemo(() => catalog.data ?? [], [catalog.data]);
  const source = useMemo(() => active.data ?? [], [active.data]);

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return source.filter(
      (e) =>
        (admin || filters.category === "all" || e.category === filters.category) &&
        (admin || filters.city === "all" || e.city === filters.city) &&
        (filters.status === "all" || e.status === filters.status) &&
        (filters.year === "all" || String(e.year) === filters.year) &&
        (!q || [e.name, e.id, e.organizer].some((v) => v.toLowerCase().includes(q))),
    );
  }, [filters, source, admin]);

  const categories = admin ? (meta.data?.categories ?? []) : unique(all.map((e) => e.category));
  const cities = admin ? (meta.data?.cities ?? []) : unique(all.map((e) => e.city));
  const years = unique(all.map((e) => e.year)).sort();

  const chips = [
    filters.search.trim() && { key: "search" as const, label: `Query: “${filters.search.trim()}”`, accent: true },
    filters.category !== "all" && { key: "category" as const, label: `Category: ${filters.category}` },
    filters.status !== "all" && { key: "status" as const, label: `Status: ${statusMeta(filters.status).label}` },
    filters.year !== "all" && { key: "year" as const, label: `Date: ${filters.year}` },
    filters.city !== "all" && { key: "city" as const, label: `City: ${filters.city}` },
  ].filter((c) => !!c);

  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / rowsPerPage));
  const current = Math.min(page, pages);
  const firstRow = total ? (current - 1) * rowsPerPage + 1 : 0;
  const pageRows = rows.slice((current - 1) * rowsPerPage, current * rowsPerPage);
  const lastRow = total ? firstRow + pageRows.length - 1 : 0;
  const pickedRows = source.filter((e) => selected.has(e.id));
  const allSelected = pageRows.length > 0 && pageRows.every((e) => selected.has(e.id));

  const published = all.filter((e) => e.status === "published").length;
  const pendingReview = all.filter((e) => e.status === PENDING_STATUS).length;
  const staged = all.filter((e) => e.status === "draft").length + pendingReview;
  const stopped = all.filter((e) => e.status === "cancelled" || e.status === "unpublished").length;
  const cityCount = unique(all.map((e) => e.city)).length;

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const next = new Set(s);
      for (const e of pageRows) {
        if (allSelected) next.delete(e.id);
        else next.add(e.id);
      }
      return next;
    });

  const exportRows = (list: EventRow[]) => {
    if (!list.length) return toast("Nothing to export");
    downloadCsv(`tixoza-events-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Event ID", "Name", "Organizer", "Category", "Start", "End", "Venue", "City", "Sold", "Capacity", "Status"],
      ...list.map((e) => [e.id, e.name, e.organizer, e.category, e.startAt, e.endAt, e.venue, e.city, e.sold ?? "", e.capacity ?? "", statusMeta(e.status).label]),
    ]);
    toast.success(`Exported ${list.length} ${list.length === 1 ? "event" : "events"}`);
  };

  const keepFailed = (ids: string[]) => setSelected(new Set(ids));
  const confirmDelete = (list: EventRow[]) =>
    remove.mutate(named(list), {
      onSuccess: (result) => {
        reportBulk(result, "deleted");
        keepFailed(result.failed.map((f) => f.item.id));
        setModal(null);
      },
    });
  const submitForReview = (e: EventRow) => change.mutate({ events: named([e]), status: PENDING_STATUS }, { onSuccess: (result) => reportBulk(result, "submitted for review") });

  const destination = (e: EventRow) => (admin ? `${ORGANIZER_EVENT_REVIEW}/${e.id}` : organizerEventManage(e.id));
  const menuFor = (e: EventRow): RowMenuItem[] =>
    admin
      ? [{ label: "Change status", onSelect: () => setModal({ type: "status", rows: [e] }) }]
      : [
          ...(e.status === "draft" ? [{ label: "Submit for review", onSelect: () => submitForReview(e) }] : []),
          { label: "Delete", danger: true, onSelect: () => setModal({ type: "delete", rows: [e] }) },
          ...(isCancelled(e) ? [] : [{ label: "Cancel Event", danger: true, onSelect: () => setModal({ type: "cancel", event: e }) }]),
        ];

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
              <span className={`size-2 rounded-full ${catalog.isError ? "bg-rose-500" : "bg-emerald-600"}`} />
              {catalog.dataUpdatedAt ? `Synced ${new Date(catalog.dataUpdatedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : "Syncing"}
            </span>
          </div>
          <p className={`mt-[5px] text-sm leading-5 ${SUB}`}>{admin ? "Manage, monitor, and maintain live and staged events across the platform." : "Create, manage, and track your events."}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button type="button" onClick={() => exportRows(rows)} className={`${OUTLINE_BTN} h-[34px] px-3.5`}>
            <Download className="size-3.5" /> Export CSV
          </button>
          {admin ? (
            <button type="button" disabled title={BACKEND_PENDING} className="flex h-8 cursor-not-allowed items-center gap-1.5 rounded-md bg-brand-accent px-3 text-xs font-semibold text-white opacity-50">
              <Plus className="size-4" /> Create Event
            </button>
          ) : (
            <Link href={ORGANIZER_NEW_EVENT} className="flex h-8 items-center gap-1.5 rounded-md bg-brand-accent px-3 text-xs font-semibold text-white hover:bg-[#b23546]">
              <Plus className="size-4" /> Create Event
            </Link>
          )}
        </div>
      </section>

      {/* Catalog tabs */}
      <div className="mt-6 flex flex-wrap gap-[9px]">
        <span className="flex h-[30px] items-center gap-2.5 rounded-md bg-brand-accent px-4 text-xs font-semibold text-white">
          Catalog: {plural(all.length, "Event")}
          <span className="size-1.5 rounded-full bg-white" />
        </span>
        {admin && (
          <Link href={ORGANIZER_EVENT_REVIEW} className={`${OUTLINE_BTN} h-[30px] px-3.5`}>
            Review &amp; Approval
            <span className="ml-1 rounded-full bg-[#FFDADC] px-1.5 text-[11px] font-semibold leading-4 text-[#8A1C32]">{pendingReview}</span>
          </Link>
        )}
        <button type="button" disabled title={BACKEND_PENDING} className={`${OUTLINE_BTN} h-[30px] px-4 disabled:cursor-not-allowed disabled:opacity-50`}>
          Archived &amp; Purged
        </button>
      </div>

      {/* KPIs */}
      <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Event metrics">
        <Kpi label="Total Events" value={all.length} icon={CalendarCheck} iconCls="bg-[#F6E6EA] text-[#6B0F2A]">
          {cityCount ? `across ${fmt(cityCount)} ${cityCount === 1 ? "city" : "cities"}` : "in the catalog"}
        </Kpi>
        <Kpi label="Published" value={published} icon={BadgeCheck} iconCls="bg-emerald-50 text-emerald-700">
          <span className="size-2 rounded-full bg-emerald-600" />
          {percent(published, all.length)} of catalog
        </Kpi>
        <Kpi label="Draft & Staging" value={staged} icon={FilePenLine} iconCls="bg-amber-50 text-amber-700">
          <span className="size-2 rounded-full bg-amber-500" />
          {percent(staged, all.length)} of catalog
        </Kpi>
        <Kpi label="Cancelled / Unpublished" value={stopped} icon={CalendarX2} iconCls="bg-rose-50 text-rose-600">
          <span className="size-2 rounded-full bg-rose-500" />
          {percent(stopped, all.length)} of catalog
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
            options={[{ value: "all", label: "All Categories" }, ...categories.map((c) => ({ value: c, label: c }))]}
          />
          <FilterSelect
            label="Status"
            value={filters.status}
            onChange={(v) => set("status", v)}
            className="min-w-[140px] flex-1 xl:w-[152px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Status: All Statuses" },
              ...EVENT_STATUSES.map((s) => ({ value: s, label: `Status: ${statusMeta(s).label}` })),
            ]}
          />
          <FilterSelect
            label="Date"
            value={filters.year}
            onChange={(v) => set("year", v)}
            className="min-w-[140px] flex-1 xl:w-[148px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Date: All Years" },
              ...years.map((y) => ({ value: y, label: `Date: ${y}` })),
            ]}
          />
          <FilterSelect
            label="City"
            value={filters.city}
            onChange={(v) => set("city", v)}
            className="min-w-[120px] flex-1 xl:w-[124px] xl:min-w-0 xl:flex-none"
            options={[{ value: "all", label: "City: All Cities" }, ...cities.map((c) => ({ value: c, label: `City: ${c}` }))]}
          />
          <button type="button" onClick={reset} className="flex h-[34px] items-center gap-1 px-3 text-xs font-semibold text-[#7A1230] hover:underline cursor-pointer xl:ml-1">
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
              <button type="button" onClick={reset} className="text-xs font-medium text-[#7A1230] underline cursor-pointer">
                Clear all
              </button>
            </>
          ) : (
            <span className={`text-xs ${GREY}`}>None</span>
          )}
          <p className={`ml-auto text-xs ${GREY}`} aria-live="polite">
            Showing <b className={`font-semibold ${NAVY}`}>{total ? `${firstRow}–${lastRow}` : "0"}</b> of <b className={`font-semibold ${NAVY}`}>{fmt(total)}</b> {total === 1 ? "event" : "events"}
          </p>
        </div>
      </section>

      {/* Batch bar */}
      {selected.size > 0 && (
        <section aria-label="Batch actions" className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#283044] px-4 py-2.5 shadow-[0_3px_8px_rgba(19,27,46,0.18)] xl:h-[46px] xl:py-0">
          <span className="grid size-5 place-items-center rounded-full bg-[#6B0F2A] text-[11px] font-semibold text-white">{selected.size}</span>
          <span className="text-xs font-semibold text-white">{selected.size === 1 ? "Event" : "Events"} Selected</span>
          <span className="hidden text-xs text-zinc-400 sm:inline">| Apply batch status or export</span>
          <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
            <button type="button" onClick={() => setModal({ type: "status", rows: pickedRows })} className="flex h-[26px] items-center gap-1 rounded bg-[#3A4256] px-2.5 text-xs font-medium text-white hover:bg-[#465069] cursor-pointer">
              <ArrowLeftRight className="size-3.5" /> Change Status
            </button>
            <button type="button" onClick={() => exportRows(pickedRows)} className="flex h-[26px] items-center gap-1 rounded bg-[#3A4256] px-2.5 text-xs font-medium text-white hover:bg-[#465069] cursor-pointer">
              <Download className="size-3.5" /> Export Selected
            </button>
            {!admin && (
              <button type="button" onClick={() => setModal({ type: "delete", rows: pickedRows })} className="flex h-[26px] items-center gap-1 rounded bg-[#BA1A1A] px-2.5 text-xs font-medium text-white hover:bg-[#A11414] cursor-pointer">
                <Trash2 className="size-3.5" /> Delete
              </button>
            )}
            <button type="button" disabled title={BACKEND_PENDING} className="flex h-[26px] cursor-not-allowed items-center gap-1 rounded bg-[#BA1A1A] px-2.5 text-xs font-medium text-white opacity-50">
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
        <div className={`hidden h-[46px] items-center border-b-2 border-[#EEEEF0] bg-[#FAFAFA] pl-4 pr-3 text-[11px] font-semibold uppercase tracking-[0.06em] ${GREY} lg:grid ${COLS}`}>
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
        <DataState query={active} empty={!source.length} emptyLabel={admin ? "No events yet" : "You haven't created any events yet"}>
        <ul>
          {pageRows.map((e) => {
            const cancelled = isCancelled(e);
            const status = statusMeta(e.status);
            const isSelected = selected.has(e.id);
            return (
              <li
                key={e.id}
                className={`grid grid-cols-[28px_1fr] items-center gap-x-2 gap-y-3 border-b-2 border-[#EEEEF0] px-4 py-3 last:border-b-0 lg:gap-0 lg:py-[13.5px] lg:pl-4 lg:pr-3 ${COLS} ${
                  isSelected ? "bg-[#FFF7F8]" : cancelled ? "bg-[#FFFCFC]" : ""
                }`}
              >
                <input type="checkbox" aria-label={`Select ${e.name}`} checked={isSelected} onChange={() => toggle(e.id)} className="size-4 accent-brand-accent" />
                <div className="flex min-w-0 items-center gap-2.5 lg:pr-3 xl:pr-6">
                  <EventThumbnail event={e} />
                  <div className="min-w-0">
                    <div title={e.name} className={`truncate text-sm font-semibold leading-5 ${cancelled ? "text-zinc-500 line-through" : NAVY}`}>
                      {e.name}
                    </div>
                    <div className="mt-px flex items-center gap-1 text-xs leading-[18px]">
                      <span className="shrink-0 rounded border border-[#E4E4E7] bg-zinc-100 px-1 font-['Roboto_Mono',monospace] text-[10px] font-semibold leading-4 text-[#52525B]">{e.code}</span>
                      <span className={GREY}>•</span>
                      <span className={`truncate ${cancelled ? "font-medium text-rose-600" : GREY}`}>{e.tagline}</span>
                    </div>
                  </div>
                </div>
                <div className="col-span-2 grid grid-cols-2 items-start gap-x-4 gap-y-3 pl-9 sm:grid-cols-4 lg:contents">
                  <div className="min-w-0 lg:pr-3">
                    <CellLabel>Organizer</CellLabel>
                    <div className={`flex items-center gap-1 text-[13px] font-semibold leading-[18px] ${NAVY}`}>
                      <span title={organizerOf(e)} className="truncate">
                        {organizerOf(e)}
                      </span>
                    </div>
                  </div>
                  <div className="min-w-0 lg:pr-2">
                    <CellLabel>Category</CellLabel>
                    <span title={e.category || undefined} className={`flex h-[22px] w-fit max-w-full items-center rounded-full bg-zinc-100 px-2 text-xs font-semibold ${NAVY}`}>
                      <span className="truncate">{e.category || "Uncategorized"}</span>
                    </span>
                  </div>
                  <div>
                    <CellLabel>Event Date</CellLabel>
                    <div className={`text-[13px] font-medium leading-[18px] ${cancelled ? GREY : NAVY}`}>{e.date === "—" ? "Date not set" : e.date}</div>
                    <div className={`text-xs leading-4 ${cancelled ? "text-zinc-400" : GREY}`}>{e.dateNote}</div>
                  </div>
                  <div className="min-w-0 lg:pr-3 xl:pr-7">
                    <CellLabel>City / Venue</CellLabel>
                    <div className={`break-words text-[13px] font-medium leading-4 ${cancelled ? GREY : NAVY}`}>{e.venue || "Venue not set"}</div>
                    <div className={`text-xs leading-4 ${cancelled ? "text-zinc-400" : GREY}`}>{e.location}</div>
                  </div>
                  <TicketsCell event={e} />
                  <div>
                    <CellLabel>Status</CellLabel>
                    <span className={`flex h-[21px] w-fit items-center gap-1 whitespace-nowrap rounded-full px-1.5 text-xs font-semibold ${status.pill}`}>
                      <span className={`size-1.5 rounded-full ${status.dot}`} />
                      {status.label}
                    </span>
                  </div>
                  <span className="flex items-center gap-0.5 lg:-mr-3 lg:justify-self-end">
                    <Link href={destination(e)} className={`relative grid h-6 w-fit place-items-center rounded bg-zinc-100 px-2.5 text-xs font-semibold hover:bg-zinc-200 ${NAVY}`}>
                      {admin ? (e.status === PENDING_STATUS ? "Review" : "View") : "Manage"}
                    </Link>
                    <RowMenu label={`More actions for ${e.name}`} className="h-6 w-3" items={menuFor(e)} />
                  </span>
                </div>
              </li>
            );
          })}
          {!rows.length && (
            <li className="px-4 py-14 text-center">
              <p className={`text-sm font-medium ${NAVY}`}>No events match these filters</p>
              <button type="button" onClick={reset} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                Reset filters
              </button>
            </li>
          )}
        </ul>
        </DataState>

        <div className="flex flex-col gap-3 border-t border-[#E6E6E9] bg-[#FAFAFA] px-4 py-3 lg:h-[52px] lg:flex-row lg:items-center lg:justify-between lg:py-0">
          <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-xs ${GREY}`}>
            <span>
              Showing <b className={`font-semibold ${NAVY}`}>{firstRow}</b> to <b className={`font-semibold ${NAVY}`}>{lastRow}</b> of{" "}
              <b className={`font-semibold ${NAVY}`}>{fmt(total)}</b> {total === 1 ? "entry" : "entries"}
            </span>
            <label className="flex items-center gap-1.5">
              Rows:
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setPage(1);
                  setRowsPerPage(Number(e.target.value));
                }}
                className={`h-[22px] w-[89px] appearance-none rounded border border-[#E4E4E7] bg-white pl-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </label>
          </div>
          <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
            <PageButton disabled={current === 1} onClick={() => setPage(current - 1)}>
              <ArrowLeft className="size-3" /> Previous
            </PageButton>
            <PageButton active>{current}</PageButton>
            <span className={`text-xs ${GREY}`}>of {fmt(pages)}</span>
            <PageButton disabled={current === pages} onClick={() => setPage(current + 1)}>
              Next <ArrowRight className="size-3" />
            </PageButton>
          </nav>
        </div>
      </section>

      {modal?.type === "status" && <ChangeStatusModal events={named(modal.rows)} role={role} onClose={() => setModal(null)} onDone={keepFailed} />}
      {modal?.type === "cancel" && <CancelEventModal event={{ id: modal.event.id, name: modal.event.name, sold: modal.event.sold }} onClose={() => setModal(null)} />}
      {modal?.type === "delete" && (
        <ConfirmModal
          title={modal.rows.length === 1 ? `Delete “${modal.rows[0]!.name}”?` : `Delete ${modal.rows.length} events?`}
          subtitle="This can't be undone."
          confirmLabel="Delete"
          pending={remove.isPending}
          onConfirm={() => confirmDelete(modal.rows)}
          onClose={() => setModal(null)}
        >
          <p className="text-[13px] leading-5 text-zinc-800">Events that already have orders can&apos;t be deleted. Cancel those instead.</p>
        </ConfirmModal>
      )}

      <div className="-mx-4 mt-[83px] hidden h-[33px] border-t-2 border-[#F1F1F3] sm:-mx-6 lg:block" aria-hidden />
    </div>
  );
}

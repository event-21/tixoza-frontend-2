"use client";

// Screen 02: the organizer's events with search, status filter and pagination.
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, CalendarPlus, Eye, MapPin, MoreVertical, Pencil, Plus } from "lucide-react";
import { ORGANIZER_NEW_EVENT, organizerEvent, organizerEventEdit, type OrganizerEventTab } from "@/lib/organizer";
import { EVENT_FILTERS, toDashboardEvent, useMyEvents, type DashboardEvent } from "@/lib/organizer-flow/dashboard";
import { Card, Chip, cx, EmptyState, LinkButton, StatusBadge, type BadgeTone } from "../ui/kit";
import { DataTable, Pagination, usePage, type Column } from "../ui/table";
import { Select } from "../ui/form";
import { ToolbarSearch } from "./parts";
import { formatCount, formatNumericDate } from "../ui/format";

const PAGE_SIZE = 6;
/** The design draws "Completed" in purple. */
const TONE: Record<string, BadgeTone> = { completed: "purple" };

const ICON_LINK = "grid size-8 shrink-0 place-items-center rounded-lg transition-colors";

const MORE_LINKS: { tab: OrganizerEventTab; label: string }[] = [
  { tab: "tickets", label: "Ticket types" },
  { tab: "orders", label: "Orders" },
  { tab: "scanner", label: "Scanner" },
  { tab: "uploads", label: "Uploads" },
  { tab: "reviews", label: "Reviews" },
];

/** "⋮": jumps straight to a tab of the event. Closes on outside click and Esc. */
function MoreMenu({ event }: { event: DashboardEvent }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={`More actions for ${event.name}`}
        title="More"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cx(ICON_LINK, "bg-[#F4F4F5] text-[#52525B] hover:bg-[#E9E9EC] cursor-pointer")}
      >
        <MoreVertical className="size-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[0_12px_30px_rgba(0,0,0,0.12)]">
          {MORE_LINKS.map((l) => (
            <Link key={l.tab} role="menuitem" href={organizerEvent(event.id, l.tab)} className="block px-4 py-2 text-sm text-ink hover:bg-page" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function EventsTab() {
  const events = useMyEvents();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (events.data ?? [])
      .map((e) => toDashboardEvent(e))
      .filter((e) => (!status || e.displayStatus === status) && (!q || e.name.toLowerCase().includes(q) || e.tags.some((t) => t.toLowerCase().includes(q)) || e.venue.toLowerCase().includes(q) || e.city.toLowerCase().includes(q)))
      .sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt));
  }, [events.data, search, status]);
  const view = usePage(rows, PAGE_SIZE, page);

  const columns: Column<DashboardEvent>[] = [
    {
      key: "event",
      header: "Event",
      className: "w-[140px] pr-0",
      cell: (e) =>
        e.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- API images come from any host
          <img src={e.image} alt="" className="-my-[5px] h-[62px] w-[112px] rounded-lg object-cover" />
        ) : (
          <span className="-my-[5px] block h-[62px] w-[112px] rounded-lg bg-[linear-gradient(90deg,#421824_0%,#C73F50_100%)]" aria-hidden="true" />
        ),
    },
    {
      key: "name",
      header: "Name & Tags",
      className: "w-[300px]",
      cell: (e) => (
        <div className="min-w-0">
          <Link href={organizerEvent(e.id)} className="font-semibold text-ink hover:text-brand-accent">
            {e.name}
          </Link>
          {e.tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {e.tags.slice(0, 3).map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
              {e.tags.length > 3 && <Chip tone="grey">+{e.tags.length - 3}</Chip>}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "Date & Venue",
      className: "w-[300px]",
      cell: (e) => (
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-medium text-ink">
            <CalendarDays className="size-4 shrink-0 text-body" aria-hidden="true" />
            {formatNumericDate(e.startAt)}
          </div>
          <div className="flex items-center gap-2 text-[13px] text-body">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {[e.venue, e.city].filter(Boolean).join(", ") || "—"}
          </div>
        </div>
      ),
    },
    { key: "status", header: "Status", className: "w-[170px]", cell: (e) => <StatusBadge status={e.displayStatus} tone={TONE[e.displayStatus]} /> },
    { key: "capacity", header: "Capacity", className: "w-[100px]", cell: (e) => formatCount(e.capacity) },
    {
      key: "actions",
      header: "Actions",
      cell: (e) => (
        <div className="flex items-center gap-2">
          <Link href={organizerEvent(e.id)} aria-label={`View ${e.name}`} title="View" className={cx(ICON_LINK, "bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]")}>
            <Eye className="size-4" />
          </Link>
          {e.status === "cancelled" ? (
            <span title="Cancelled events can't be edited" aria-disabled="true" className={cx(ICON_LINK, "bg-[#FEF2F2] text-[#DC2626] opacity-50")}>
              <Pencil className="size-4" />
            </span>
          ) : (
            <Link href={organizerEventEdit(e.id)} aria-label={`Edit ${e.name}`} title="Edit" className={cx(ICON_LINK, "bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]")}>
              <Pencil className="size-4" />
            </Link>
          )}
          <MoreMenu event={e} />
        </div>
      ),
    },
  ];

  const hasEvents = !!events.data?.length;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <ToolbarSearch
          aria-label="Search events"
          placeholder="Search events…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="w-full sm:w-[360px]"
        />
        <Select
          aria-label="Filter by status"
          placeholder="All Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          options={EVENT_FILTERS}
          className="w-full sm:w-[200px]"
        />
        <LinkButton href={ORGANIZER_NEW_EVENT} className="h-10 px-5 sm:ml-auto">
          <Plus className="size-4" aria-hidden="true" />
          Create Event
        </LinkButton>
      </div>

      <div className="mt-5">
        <DataTable
          caption="Your events"
          head="soft"
          columns={columns}
          rows={view.slice}
          rowKey={(e) => e.id}
          loading={events.isPending}
          error={events.error}
          onRetry={() => void events.refetch()}
          minWidth={1100}
          empty={
            hasEvents ? (
              <p className="px-6 py-14 text-center text-sm text-body">No events match your search.</p>
            ) : (
              <EmptyState
                icon={CalendarPlus}
                title="No events yet"
                text="Create your first event to start selling tickets."
                action={
                  <LinkButton href={ORGANIZER_NEW_EVENT}>
                    <Plus className="size-4" aria-hidden="true" />
                    Create Event
                  </LinkButton>
                }
              />
            )
          }
        />
      </div>
      <Pagination from={view.from} to={view.to} total={view.total} noun={view.total === 1 ? "event" : "events"} page={view.current} pages={view.pages} onPage={setPage} />
    </Card>
  );
}

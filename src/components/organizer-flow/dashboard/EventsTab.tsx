"use client";

// Screen 02: the organizer's events with search, status filter and pagination.
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { CalendarDays, CalendarPlus, Eye, MapPin, MoreVertical, Pencil, Plus } from "lucide-react";
import { ORGANIZER_NEW_EVENT, organizerEvent, organizerEventEdit, type OrganizerEventTab } from "@/lib/organizer";
import { EVENT_FILTERS, toDashboardEvent, useMyEvents, type DashboardEvent } from "@/lib/organizer-flow/dashboard";
import { Card, Chip, cx, EmptyState, ErrorState, LinkButton, Skeleton, StatusBadge, type BadgeTone } from "../ui/kit";
import { DataTable, Pagination, usePage, type Column } from "../ui/table";
import { Select } from "../ui/form";
import { ToolbarSearch } from "./parts";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";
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

/** "⋮": jumps straight to a tab of the event. The list is portalled, so the table's scroll box never clips it, and flips up near the bottom edge. */
function MoreMenu({ event }: { event: DashboardEvent }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={`More actions for ${event.name}`}
        title="More"
        className={cx(ICON_LINK, "bg-hex-f4f4f5 text-hex-52525b hover:bg-hex-e9e9ec data-[popup-open]:bg-hex-e9e9ec cursor-pointer")}
      >
        <MoreVertical className="size-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={12} className="isolate z-[200] outline-none">
          {/* No fade/scale: a half-transparent frame let the ⋮ buttons of the rows below show through the list. */}
          <Menu.Popup className="w-44 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-[0_12px_30px_rgba(0,0,0,0.16)] outline-none">
            {MORE_LINKS.map((l) => (
              <Menu.LinkItem
                key={l.tab}
                closeOnClick
                render={<Link href={organizerEvent(event.id, l.tab)} />}
                className="block px-4 py-2 text-sm text-ink outline-none data-[highlighted]:bg-page"
              >
                {l.label}
              </Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** Phone row: poster, name, date · place and status open the event; edit and ⋮ sit on the right. */
function EventListItem({ event: e }: { event: DashboardEvent }) {
  const place = e.city || e.venue;
  return (
    <li className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2.5">
      <Link href={organizerEvent(e.id)} className="flex min-w-0 flex-1 items-center gap-3">
        {e.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- API images come from any host
          <img src={e.image} alt="" className="h-[54px] w-[72px] shrink-0 rounded-lg object-cover" />
        ) : (
          <span className="h-[54px] w-[72px] shrink-0 rounded-lg bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-semibold leading-5 text-ink">{e.name}</span>
          <span className="mt-0.5 block truncate text-xs leading-4 text-body">{[formatNumericDate(e.startAt), place].filter(Boolean).join(" · ")}</span>
          <StatusBadge status={e.displayStatus} tone={TONE[e.displayStatus]} className="mt-1.5" />
        </span>
      </Link>
      <div className="flex shrink-0 flex-col items-center gap-1.5">
        {e.status === "cancelled" ? (
          <span title="Cancelled events can't be edited" aria-disabled="true" className={cx(ICON_LINK, "bg-hex-fef2f2 text-destructive opacity-50")}>
            <Pencil className="size-4" />
          </span>
        ) : (
          <Link href={organizerEventEdit(e.id)} aria-label={`Edit ${e.name}`} title="Edit" className={cx(ICON_LINK, "bg-hex-fef2f2 text-destructive hover:bg-hex-fee2e2")}>
            <Pencil className="size-4" />
          </Link>
        )}
        <MoreMenu event={e} />
      </div>
    </li>
  );
}

/** Links and buttons inside a clickable row handle their own click; this keeps it from also opening the row. */
const stopRowClick = (e: React.SyntheticEvent) => e.stopPropagation();

export function EventsTab() {
  const router = useRouter();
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
          <span className="-my-[5px] block h-[62px] w-[112px] rounded-lg bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)]" aria-hidden="true" />
        ),
    },
    {
      key: "name",
      header: "Name & Tags",
      className: "w-[300px]",
      cell: (e) => (
        <div className="min-w-0">
          <Link href={organizerEvent(e.id)} onClick={stopRowClick} className="font-semibold text-ink hover:text-brand-accent">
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
        // The ⋮ menu is portalled, but React still bubbles its clicks through this div, so this guards it too.
        <div className="flex w-fit items-center gap-2" onClick={stopRowClick}>
          <Link href={organizerEvent(e.id)} aria-label={`View ${e.name}`} title="View" className={cx(ICON_LINK, "bg-hex-eff6ff text-hex-2563eb hover:bg-hex-dbeafe")}>
            <Eye className="size-4" />
          </Link>
          {e.status === "cancelled" ? (
            <span title="Cancelled events can't be edited" aria-disabled="true" className={cx(ICON_LINK, "bg-hex-fef2f2 text-destructive opacity-50")}>
              <Pencil className="size-4" />
            </span>
          ) : (
            <Link href={organizerEventEdit(e.id)} aria-label={`Edit ${e.name}`} title="Edit" className={cx(ICON_LINK, "bg-hex-fef2f2 text-destructive hover:bg-hex-fee2e2")}>
              <Pencil className="size-4" />
            </Link>
          )}
          <MoreMenu event={e} />
        </div>
      ),
    },
  ];

  const hasEvents = !!events.data?.length;
  const empty = hasEvents ? (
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
  );

  return (
    <Card className="p-4 sm:p-6">
      {/* Phones: search on its own row, then the status filter and a compact "+ Create" side by side. */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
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
          className="min-w-0 flex-1 sm:w-[200px] sm:flex-none"
        />
        <LinkButton href={ORGANIZER_NEW_EVENT} size="lg" aria-label="Create Event" className="sm:ml-auto sm:h-10">
          <Plus className="size-4" aria-hidden="true" />
          <span className="sm:hidden">Create</span>
          <span className="hidden sm:inline">Create Event</span>
        </LinkButton>
      </div>

      {/* Phones: a compact list instead of the 1,100px-wide table that scrolled sideways. */}
      <div className="mt-4 md:hidden">
        {events.isPending ? (
          <ul aria-label="Loading events" className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex gap-3 rounded-xl border border-line p-3">
                <Skeleton className="h-[54px] w-[72px] shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </li>
            ))}
          </ul>
        ) : events.isError ? (
          <ErrorState error={events.error} onRetry={() => void events.refetch()} />
        ) : view.slice.length ? (
          <ul aria-label="Your events" className="space-y-2.5">
            {view.slice.map((e) => (
              <EventListItem key={e.id} event={e} />
            ))}
          </ul>
        ) : (
          empty
        )}
      </div>

      <div className="mt-5 hidden md:block">
        <DataTable
          caption="Your events"
          head="soft"
          columns={columns}
          rows={view.slice}
          rowKey={(e) => e.id}
          onRowClick={(e) => {
            // Selecting text in a row shouldn't open the event.
            if (window.getSelection()?.toString()) return;
            const href = organizerEvent(e.id);
            startNavigationProgress(href);
            router.push(href);
          }}
          loading={events.isPending}
          error={events.error}
          onRetry={() => void events.refetch()}
          minWidth={1100}
          empty={empty}
        />
      </div>
      <Pagination from={view.from} to={view.to} total={view.total} noun={view.total === 1 ? "event" : "events"} page={view.current} pages={view.pages} onPage={setPage} />
    </Card>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminOnly } from "@/components/portal/OrganizerGate";
import { ApprovePublishModal } from "@/components/portal/modals/EventModals";
import { BACKEND_PENDING, DataState } from "@/components/portal/ui/DataState";
import { Bone } from "@/components/ui/skeletons";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { toast } from "sonner";
import { ChevronRight, CircleCheck, CircleMinus, ClipboardClock, FilePenLine, FilterX, ImageOff, RefreshCcw, Search } from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { ADMIN_EVENT_REVIEW, ADMIN_EVENTS } from "@/lib/organizer";
import { CHANGES_STATUS, REJECT_STATUS, formatDate, statusMeta, type EventRow } from "@/lib/portal/eventsAdapters";
import { toastError, useAdminEventPatch, useEventRows, useEventsMeta, usePendingEvents } from "@/lib/portal/eventsQueries";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";

const GREY = "text-body";
const NAVY = "text-ink";
const CARD = "rounded-xl bg-surface shadow-[0_1px_4px_rgba(19,27,46,0.08)]";
const CONTROL = "h-[29px] rounded-md bg-hex-f2f3ff";
const COLS = "xl:grid-cols-[minmax(0,316fr)_minmax(0,210fr)_minmax(0,136fr)_minmax(0,160fr)_minmax(0,172fr)_120px_86px]";
const PER_PAGE = 10;

const DEFAULTS = { search: "", category: "all", bucket: "all" };
type Filters = typeof DEFAULTS;

type SubmittedBucket = "today" | "yesterday" | "earlier";
const BUCKETS: { value: SubmittedBucket; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "earlier", label: "Earlier" },
];

function bucketOf(iso: string): SubmittedBucket {
  const day = new Date(iso);
  const today = new Date();
  const days = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime()) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : "earlier";
}

function Kpi({
  label,
  value,
  unit,
  icon: Icon,
  iconCls,
  pillCls,
  dotCls,
  loading,
  children,
}: {
  label: string;
  value: number | string;
  loading?: boolean;
  unit: string;
  icon: React.ElementType;
  iconCls: string;
  pillCls: string;
  dotCls: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`${CARD} relative h-[129px] px-4 pt-[15px]`}>
      <Icon className={`absolute right-4 top-3.5 size-[18px] ${iconCls}`} />
      <div className={`text-xs font-medium uppercase leading-4 tracking-[0.06em] ${GREY}`}>{label}</div>
      <div className="mt-2 flex items-baseline gap-2.5">
        {loading ? <Bone className="h-10 w-14" /> : <span className="text-4xl font-bold leading-10 text-foreground">{value}</span>}
        <span className={`text-sm ${GREY}`}>{unit}</span>
      </div>
      <span className={`mt-[17px] flex h-[19px] w-fit items-center gap-1.5 rounded-full px-2 text-xs font-medium ${pillCls}`}>
        <span className={`size-1.5 rounded-full ${dotCls}`} />
        {children}
      </span>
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
    <Dropdown aria-label={label} value={value} onValueChange={onChange} options={options} className={`pl-3 pr-2 text-sm ${CONTROL} ${NAVY} ${className}`} />
  );
}

function Queue() {
  const router = useRouter();
  const meta = useEventsMeta();
  const catalog = useEventRows();
  const [publishing, setPublishing] = useState<EventRow | null>(null);
  const [filters, setFilters] = useState(DEFAULTS);
  const [page, setPage] = useState(1);
  const queue = usePendingEvents(filters.category === "all" ? "" : filters.category);
  const patch = useAdminEventPatch();
  const set = (key: keyof Filters, value: string) => {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  };
  const clear = () => {
    setPage(1);
    setFilters(DEFAULTS);
  };

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return (queue.data ?? []).filter((s) => (filters.bucket === "all" || bucketOf(s.createdAt) === filters.bucket) && (!q || [s.name, s.id, s.organizer].some((v) => v.toLowerCase().includes(q))));
  }, [filters, queue.data]);

  const all = catalog.data;
  const statusCount = (status: string) => all?.filter((e) => e.status === status).length ?? "—";
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const current = Math.min(page, pages);
  const pageRows = rows.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const range = total ? `${(current - 1) * PER_PAGE + 1}–${(current - 1) * PER_PAGE + pageRows.length}` : "0";
  const pendingLabel = statusMeta("pending_approval");

  const publish = () =>
    patch.mutate(
      { id: publishing!.id, patch: { status: "published" } },
      {
        onSuccess: () => {
          toast.success(`${publishing!.name} approved and published`);
          setPublishing(null);
        },
        onError: (err) => {
          toastError(err);
          setPublishing(null);
        },
      },
    );

  return (
    <div className="min-h-[calc(100vh-116px)] bg-surface px-4 pb-14 pt-[23px] font-['Roboto',sans-serif] sm:px-6">
      {/* Header */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium leading-4 text-hex-5b4b4f">
            Platform
            <ChevronRight className="size-3" />
            <Link href={ADMIN_EVENTS} className="hover:text-brand-accent">
              Events
            </Link>
            <ChevronRight className="size-3" />
            <span className={NAVY}>Event Review &amp; Approval</span>
          </nav>
          <h1 className={`mt-[5px] text-2xl font-bold leading-[30px] tracking-tight ${NAVY}`}>Event Review &amp; Approval</h1>
          <p className={`mt-px text-[13px] leading-5 ${GREY}`}>Review submitted events, resolve outstanding requirements, and manage publication governance.</p>
        </div>
        <div className="flex shrink-0 items-center gap-3 lg:mt-6">
          <button type="button" disabled title={BACKEND_PENDING} className={`flex h-[26px] cursor-not-allowed items-center gap-1 rounded-full bg-surface px-3 text-xs font-medium opacity-50 shadow-[0_1px_3px_rgba(19,27,46,0.08)] ${NAVY}`}>
            <RefreshCcw className="size-3.5" /> Sync Log
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="mt-[26px] grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Review metrics">
        <Kpi label="Pending Review" loading={queue.isPending} value={queue.data?.length ?? "—"} unit={queue.data?.length === 1 ? "event" : "events"} icon={ClipboardClock} iconCls="text-hex-6b0f2a" pillCls="bg-hex-ffdadc text-hex-640023" dotCls="bg-[#640023]">
          Action Required
        </Kpi>
        <Kpi label="Changes Requested" loading={catalog.isPending} value={statusCount(CHANGES_STATUS)} unit="submissions" icon={FilePenLine} iconCls="text-hex-b45309" pillCls="bg-amber-50 text-hex-92400e" dotCls="bg-amber-500">
          Awaiting organizer
        </Kpi>
        <Kpi label="Approved" loading={catalog.isPending} value={statusCount("published")} unit="published" icon={CircleCheck} iconCls="text-emerald-700" pillCls="bg-emerald-50 text-emerald-700" dotCls="bg-emerald-600">
          Live in the catalog
        </Kpi>
        <Kpi label="Rejected" loading={catalog.isPending} value={statusCount(REJECT_STATUS)} unit="rejected" icon={CircleMinus} iconCls="text-hex-ba1a1a" pillCls={`bg-hex-e4e8ff ${GREY}`} dotCls="bg-hex-ba1a1a">
          Sent back with a reason
        </Kpi>
      </section>

      {/* Filters */}
      <section className={`${CARD} mt-7 flex flex-wrap items-center gap-2 px-3 py-2.5 xl:h-[51px] xl:flex-nowrap xl:py-0`} aria-label="Filter submissions">
        <label className={`flex w-full items-center gap-2 px-3 xl:w-[320px] xl:shrink-0 ${CONTROL}`}>
          <Search className="size-4 shrink-0 text-hex-3f3f46" />
          <span className="sr-only">Search submissions</span>
          <input
            value={filters.search}
            onChange={(e) => set("search", e.target.value)}
            placeholder="Search event, ID, or organizer..."
            className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-hex-9a9aa0 ${NAVY}`}
          />
        </label>
        <FilterSelect
          label="Category"
          value={filters.category}
          onChange={(v) => set("category", v)}
          className="w-full sm:w-auto sm:min-w-[150px] sm:flex-1 xl:w-[184px] xl:min-w-0 xl:flex-none"
          options={[{ value: "all", label: "Category: All Categories" }, ...(meta.data?.categories ?? []).map((c) => ({ value: c, label: `Category: ${c}` }))]}
        />
        <FilterSelect
          label="Submission date"
          value={filters.bucket}
          onChange={(v) => set("bucket", v)}
          className="w-full sm:w-auto sm:min-w-[150px] sm:flex-1 xl:w-[171px] xl:min-w-0 xl:flex-none"
          options={[{ value: "all", label: "Submission: All Dates" }, ...BUCKETS.map((b) => ({ value: b.value, label: `Submission: ${b.label}` }))]}
        />
        <button type="button" onClick={clear} className="flex h-[29px] items-center gap-1 px-2 text-[11px] font-medium text-brand-accent hover:underline cursor-pointer xl:ml-0.5">
          <FilterX className="size-3.5" /> Clear Filters
        </button>
        <p className={`flex items-center gap-2 text-[11px] font-medium xl:ml-auto xl:pr-1 ${NAVY}`} aria-live="polite">
          <span className="size-1.5 rounded-full bg-[#6B0F2A]" />
          Showing {range} of {total} {total === 1 ? "submission" : "submissions"}
        </p>
      </section>

      {/* Table */}
      <section className={`${CARD} mt-[17px] overflow-hidden`} aria-label="Submissions">
        <div className={`hidden h-10 items-center bg-hex-f6f7ff px-4 text-xs font-semibold uppercase tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
          <span>Event &amp; Venue</span>
          <span>Organizer</span>
          <span>Category</span>
          <span>Event Date</span>
          <span>Submitted</span>
          <span>Review Status</span>
          <span className="text-right">Actions</span>
        </div>
        <DataState query={queue} empty={!queue.data?.length && filters.category === "all"} emptyLabel="Nothing is waiting for review">
          <ul>
            {pageRows.map((r) => (
              <li key={r.id} className={`grid grid-cols-1 items-center gap-y-3 border-b border-hex-eaedff p-4 last:border-b-0 xl:h-[84px] xl:gap-0 xl:px-4 xl:py-0 ${COLS}`}>
                <div className="flex min-w-0 items-center gap-3">
                  {r.image ? (
                    <img src={r.image} alt="" className="size-11 shrink-0 rounded-md object-cover" />
                  ) : (
                    <span className="grid size-11 shrink-0 place-items-center rounded-md bg-zinc-100 text-zinc-400">
                      <ImageOff className="size-[18px]" />
                    </span>
                  )}
                  <div className="min-w-0 xl:max-w-[236px]">
                    <div title={r.name} className="truncate text-base font-semibold leading-6 text-foreground">
                      {r.name}
                    </div>
                    <div className={`truncate text-[11.5px] leading-[17px] ${GREY}`}>{r.location || r.tagline}</div>
                    <span className="mt-0.5 block w-fit rounded-full bg-hex-ffdadc px-1.5 text-[10px] font-medium leading-3 text-brand-accent">{r.code}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 items-start gap-x-4 gap-y-3 sm:grid-cols-4 xl:contents">
                  <div className="text-sm font-semibold leading-5 text-foreground">{r.organizer}</div>
                  <span className={`flex h-[18px] w-fit items-center whitespace-nowrap rounded-full bg-hex-ffdadc px-2 text-[11px] font-medium ${NAVY}`}>{r.category || "—"}</span>
                  <div className="xl:pr-6">
                    <div className="text-[13px] font-semibold leading-[18px] text-foreground">{r.date}</div>
                    <div className={`text-xs leading-[14px] ${GREY}`}>{r.dateNote}</div>
                  </div>
                  <div className="text-sm leading-5 text-foreground">{formatDate(r.createdAt)}</div>
                  <div className="xl:max-w-[108px]">
                    <span className={`flex h-5 w-fit items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium ${pendingLabel.pill}`}>{pendingLabel.label}</span>
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-[17px] sm:col-span-3 xl:col-span-1 xl:-mr-[3px]">
                    <Link href={`${ADMIN_EVENT_REVIEW}/${r.id}`} className="flex h-[22px] items-center rounded-md bg-brand-accent dark:bg-[#c73f50] px-2.5 text-[11px] font-semibold text-white hover:bg-hex-b23546">
                      Review
                    </Link>
                    <RowMenu
                      label={`More actions for ${r.name}`}
                      className="size-4"
                      items={[
                        { label: "View details", onSelect: () => {
                          startNavigationProgress(`${ADMIN_EVENT_REVIEW}/${r.id}`);
                          router.push(`${ADMIN_EVENT_REVIEW}/${r.id}`);
                        } },
                        { label: "Approve & publish", onSelect: () => setPublishing(r) },
                      ]}
                    />
                  </div>
                </div>
              </li>
            ))}
            {!rows.length && (
              <li className="px-4 py-14 text-center">
                <p className={`text-sm font-medium ${NAVY}`}>No submissions match these filters</p>
                <button type="button" onClick={clear} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                  Clear filters
                </button>
              </li>
            )}
          </ul>
        </DataState>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 xl:h-[50px] xl:py-0">
          <p className={`text-[13px] ${GREY}`}>
            Showing {range} of {total} queue {total === 1 ? "submission" : "submissions"}
          </p>
          <nav aria-label="Pagination" className="flex items-center gap-1 text-xs font-medium">
            <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className={`px-2 ${current === 1 ? "text-zinc-400" : `${NAVY} cursor-pointer`}`}>
              Previous
            </button>
            <button type="button" aria-current="page" className="size-7 rounded-lg bg-brand-accent dark:bg-[#c73f50] font-semibold text-white">
              {current}
            </button>
            <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className={`px-2 font-semibold ${current === pages ? "text-zinc-400" : `${NAVY} cursor-pointer`}`}>
              Next
            </button>
          </nav>
        </div>
      </section>

      {publishing && <ApprovePublishModal subtitle={publishing.name} pending={patch.isPending} onClose={() => setPublishing(null)} onConfirm={publish} />}
    </div>
  );
}

export function EventReviewView() {
  return (
    <AdminOnly>
      <Queue />
    </AdminOnly>
  );
}

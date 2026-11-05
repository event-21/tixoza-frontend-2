"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApprovePublishModal } from "@/components/portal/modals/EventModals";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { toast } from "sonner";
import {
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleEllipsis,
  CircleMinus,
  ClipboardClock,
  FilePenLine,
  FilterX,
  Hourglass,
  RefreshCcw,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  REVIEW_KPIS,
  REVIEW_QUEUE_TOTAL,
  REVIEW_SUBMISSIONS,
  REVIEW_SYNC_ID,
  REVIEW_SYNC_TIME,
  type ReviewStatus,
  type ReviewSubmission,
  type SubmittedBucket,
} from "@/data/organizerEventReview";
import { ORGANIZER_EVENT_REVIEW, ORGANIZER_EVENTS } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const GREY = "text-[#6C6C6C]";
const NAVY = "text-[#131B2E]";
const CARD = "rounded-xl bg-white shadow-[0_1px_4px_rgba(19,27,46,0.08)]";
const CONTROL = "h-[29px] rounded-md bg-[#F2F3FF]";
const COLS = "xl:grid-cols-[minmax(0,316fr)_minmax(0,210fr)_minmax(0,136fr)_minmax(0,160fr)_minmax(0,172fr)_120px_86px]";
const comingSoon = (label: string) => toast(`${label} is coming soon`, { description: "This needs the admin APIs." });

const DEFAULTS = { search: "", status: "all", category: "all", bucket: "all" };
type Filters = typeof DEFAULTS;

const CATEGORIES = [...new Set(REVIEW_SUBMISSIONS.map((s) => s.category))];
const BUCKETS: { value: SubmittedBucket; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "earlier", label: "Earlier" },
];

const STATUS: Record<ReviewStatus, { label: string; pill: string; note: string; action: string; button: string }> = {
  pending: { label: "Pending Review", pill: "bg-[#FFDADC] text-[#8A1C32]", note: "text-[#4B4B4B]", action: "Review", button: "bg-brand-accent text-white hover:bg-[#b23546]" },
  ready: { label: "Ready to Publish", pill: "bg-emerald-100 text-emerald-800", note: "text-emerald-700", action: "Publish", button: "bg-emerald-800 text-white hover:bg-emerald-900" },
  changes: { label: "Changes Req.", pill: "bg-amber-100 text-amber-800", note: "text-[#B45309]", action: "Details", button: "bg-[#E4E8FF] text-[#131B2E] hover:bg-[#D8DEFF]" },
};

function Kpi({
  label,
  value,
  unit,
  icon: Icon,
  iconCls,
  pillCls,
  dotCls,
  children,
}: {
  label: string;
  value: number;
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
        <span className="text-4xl font-bold leading-10 text-black">{value}</span>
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
    <span className={`relative flex items-center ${CONTROL} ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`size-full appearance-none rounded-md bg-transparent pl-3 pr-6 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}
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

function SubmittedNote({ row }: { row: ReviewSubmission }) {
  if (row.sla) {
    return (
      <span className="flex items-center gap-0.5 text-rose-600">
        <Hourglass className="size-3" /> SLA: {row.sla} left
      </span>
    );
  }
  return row.status === "ready" ? (
    <span className="flex items-center gap-0.5 text-emerald-700">
      <CircleCheck className="size-3" /> Audit complete
    </span>
  ) : (
    <span className="flex items-center gap-0.5 text-[#B45309]">
      <CircleEllipsis className="size-3" /> Action with Host
    </span>
  );
}

export function EventReviewView() {
  const router = useRouter();
  const submissions = usePortalStore((s) => s.submissions);
  const [publishing, setPublishing] = useState<ReviewSubmission | null>(null);
  const [filters, setFilters] = useState(DEFAULTS);
  const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return submissions.filter(
      (s) =>
        (filters.status === "all" || s.status === filters.status) &&
        (filters.category === "all" || s.category === filters.category) &&
        (filters.bucket === "all" || s.bucket === filters.bucket) &&
        (!q || [s.name, s.id, s.organizer].some((v) => v.toLowerCase().includes(q))),
    );
  }, [filters, submissions]);

  // Unfiltered, the eight rows are page 1 of the sample queue; a filter can only search those eight.
  const filtered = filters.search.trim() !== "" || filters.status !== "all" || filters.category !== "all" || filters.bucket !== "all";
  const queueTotal = REVIEW_QUEUE_TOTAL + submissions.length - REVIEW_SUBMISSIONS.length;
  const total = filtered ? rows.length : queueTotal;
  const range = rows.length ? `1–${rows.length}` : "0";
  const samplePage = () => toast("Only page 1 has sample data", { description: "The other pages load once the admin APIs are connected." });

  return (
    <div className="min-h-[calc(100vh-116px)] bg-white px-4 pb-14 pt-[23px] font-['Roboto',sans-serif] sm:px-6">
      {/* Header */}
      <section className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium leading-4 text-[#5B4B4F]">
            Platform
            <ChevronRight className="size-3" />
            <Link href={ORGANIZER_EVENTS} className="hover:text-brand-accent">
              Events
            </Link>
            <ChevronRight className="size-3" />
            <span className={NAVY}>Event Review &amp; Approval</span>
          </nav>
          <h1 className={`mt-[5px] text-2xl font-bold leading-[30px] tracking-tight ${NAVY}`}>Event Review &amp; Approval</h1>
          <p className={`mt-px text-[13px] leading-5 ${GREY}`}>Review submitted events, resolve outstanding requirements, and manage publication governance.</p>
        </div>
        <div className="flex shrink-0 items-center gap-3 lg:mt-6">
          <span className={`flex h-[26px] items-center gap-2 rounded-full bg-white px-3 text-xs font-medium shadow-[0_1px_3px_rgba(19,27,46,0.08)] ${NAVY}`}>
            <span className="size-2 rounded-full bg-emerald-500" />
            Queue Live Active
          </span>
          <button type="button" onClick={() => comingSoon("Sync log")} className={`flex h-[26px] items-center gap-1 rounded-full bg-white px-3 text-xs font-medium shadow-[0_1px_3px_rgba(19,27,46,0.08)] hover:bg-zinc-50 cursor-pointer ${NAVY}`}>
            <RefreshCcw className="size-3.5" /> Sync Log
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="mt-[26px] grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Review metrics">
        <Kpi label="Pending Review" value={REVIEW_KPIS.pending} unit="events" icon={ClipboardClock} iconCls="text-[#6B0F2A]" pillCls="bg-[#FFDADC] text-[#640023]" dotCls="bg-[#640023]">
          Action Required • {REVIEW_KPIS.urgentSla} urgent SLA
        </Kpi>
        <Kpi label="Changes Requested" value={REVIEW_KPIS.changes} unit="submissions" icon={FilePenLine} iconCls="text-[#B45309]" pillCls="bg-amber-50 text-[#92400E]" dotCls="bg-amber-500">
          Awaiting Organizer response
        </Kpi>
        <Kpi label="Approved" value={REVIEW_KPIS.approved} unit="this cycle" icon={CircleCheck} iconCls="text-emerald-700" pillCls="bg-emerald-50 text-emerald-700" dotCls="bg-emerald-600">
          +{REVIEW_KPIS.approvedGrowth}% this week • Published
        </Kpi>
        <Kpi label="Rejected" value={REVIEW_KPIS.rejected} unit="archived" icon={CircleMinus} iconCls="text-[#BA1A1A]" pillCls={`bg-[#E4E8FF] ${GREY}`} dotCls="bg-[#BA1A1A]">
          Policy &amp; statutory flags
        </Kpi>
      </section>

      {/* Filters */}
      <section className={`${CARD} mt-7 flex flex-wrap items-center gap-2 px-3 py-2.5 xl:h-[51px] xl:flex-nowrap xl:py-0`} aria-label="Filter submissions">
        <label className={`flex w-full items-center gap-2 px-3 xl:w-[320px] xl:shrink-0 ${CONTROL}`}>
          <Search className="size-4 shrink-0 text-[#3F3F46]" />
          <span className="sr-only">Search submissions</span>
          <input
            value={filters.search}
            onChange={(e) => set("search", e.target.value)}
            placeholder="Search event, ID (EVT-...), or organizer..."
            className={`min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#9A9AA0] ${NAVY}`}
          />
        </label>
        <FilterSelect
          label="Review status"
          value={filters.status}
          onChange={(v) => set("status", v)}
          className="w-full sm:w-auto sm:min-w-[150px] sm:flex-1 xl:w-[184px] xl:min-w-0 xl:flex-none"
          options={[
            { value: "all", label: `Review Status: All (${queueTotal})` },
            ...(Object.keys(STATUS) as ReviewStatus[]).map((s) => ({ value: s, label: `Review Status: ${STATUS[s].label}` })),
          ]}
        />
        <FilterSelect
          label="Category"
          value={filters.category}
          onChange={(v) => set("category", v)}
          className="w-full sm:w-auto sm:min-w-[150px] sm:flex-1 xl:w-[184px] xl:min-w-0 xl:flex-none"
          options={[{ value: "all", label: "Category: All Categories" }, ...CATEGORIES.map((c) => ({ value: c, label: `Category: ${c}` }))]}
        />
        <FilterSelect
          label="Submission date"
          value={filters.bucket}
          onChange={(v) => set("bucket", v)}
          className="w-full sm:w-auto sm:min-w-[150px] sm:flex-1 xl:w-[171px] xl:min-w-0 xl:flex-none"
          options={[{ value: "all", label: "Submission: All Dates" }, ...BUCKETS.map((b) => ({ value: b.value, label: `Submission: ${b.label}` }))]}
        />
        <button type="button" onClick={() => setFilters(DEFAULTS)} className="flex h-[29px] items-center gap-1 px-2 text-[11px] font-medium text-brand-accent hover:underline cursor-pointer xl:ml-0.5">
          <FilterX className="size-3.5" /> Clear Filters
        </button>
        <p className={`flex items-center gap-2 text-[11px] font-medium xl:ml-auto xl:pr-1 ${NAVY}`} aria-live="polite">
          <span className="size-1.5 rounded-full bg-[#6B0F2A]" />
          Showing {range} of {total} submissions
        </p>
      </section>

      {/* Table */}
      <section className={`${CARD} mt-[17px] overflow-hidden`} aria-label="Submissions">
        <div className={`hidden h-10 items-center bg-[#F6F7FF] px-4 text-xs font-semibold uppercase tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
          <span>Event &amp; Venue</span>
          <span>Organizer</span>
          <span>Category</span>
          <span>Event Date</span>
          <span>Submitted &amp; SLA</span>
          <span>Review Status</span>
          <span className="text-right">Actions</span>
        </div>
        <ul>
          {rows.map((r) => {
            const s = STATUS[r.status];
            return (
              <li
                key={r.id}
                className={`grid grid-cols-1 items-center gap-y-3 border-b border-[#EAEDFF] p-4 last:border-b-0 xl:gap-0 xl:px-4 xl:py-0 ${r.roomy ? "xl:h-[98px]" : "xl:h-[84px]"} ${COLS}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img src={r.image} alt="" className="size-11 shrink-0 rounded-md object-cover" />
                  <div className="min-w-0 xl:max-w-[236px]">
                    <div className="text-base font-semibold leading-6 text-black">{r.name}</div>
                    <div className={`text-[11.5px] leading-[17px] ${GREY}`}>{r.venue}</div>
                    <span className="mt-0.5 block w-fit rounded-full bg-[#FFDADC] px-1.5 text-[10px] font-medium leading-3 text-brand-accent">{r.id}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 items-start gap-x-4 gap-y-3 sm:grid-cols-4 xl:contents">
                  <div>
                    <div className="text-sm font-semibold leading-5 text-black">{r.organizer}</div>
                    <div className={`flex items-center gap-1 text-xs leading-4 ${GREY}`}>
                      {r.badge === "verified" ? (
                        <>
                          <BadgeCheck className="size-3.5 text-blue-600" /> Verified Org
                        </>
                      ) : (
                        <>
                          <Star className="size-3.5 text-amber-500" /> Tier-1 Enterprise
                        </>
                      )}
                    </div>
                  </div>
                  <span className={`flex h-[18px] w-fit items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium ${r.categoryAlt ? "bg-[#E4E8FF]" : "bg-[#FFDADC]"} ${NAVY}`}>{r.category}</span>
                  <div className="xl:pr-6">
                    <div className="text-[13px] font-semibold leading-[18px] text-black">{r.date}</div>
                    <div className={`text-xs leading-[14px] ${GREY}`}>{r.time}</div>
                  </div>
                  <div>
                    <div className="text-sm leading-5 text-black">{r.submitted}</div>
                    <div className="text-xs font-medium leading-4">
                      <SubmittedNote row={r} />
                    </div>
                  </div>
                  <div className="xl:max-w-[108px]">
                    <span className={`flex h-5 w-fit items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium ${s.pill}`}>{s.label}</span>
                    <div className={`mt-[3px] flex items-center gap-1 text-[11px] font-medium leading-[14px] ${s.note}`}>
                      {r.status === "pending" && r.note.endsWith("outstanding") && <span className="size-1.5 shrink-0 rounded-full bg-amber-500" />}
                      {r.note}
                    </div>
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-[17px] sm:col-span-3 xl:col-span-1 xl:-mr-[3px]">
                    {r.status === "ready" ? (
                      <button type="button" onClick={() => setPublishing(r)} className={`h-[22px] rounded-md px-2.5 text-[11px] font-semibold cursor-pointer ${s.button}`}>
                        {s.action}
                      </button>
                    ) : (
                      <Link href={`${ORGANIZER_EVENT_REVIEW}/${r.id}`} className={`flex h-[22px] items-center rounded-md px-2.5 text-[11px] font-semibold ${s.button}`}>
                        {s.action}
                      </Link>
                    )}
                    <RowMenu label={`More actions for ${r.name}`} className="size-4" items={[{ label: "View details", onSelect: () => router.push(`${ORGANIZER_EVENT_REVIEW}/${r.id}`) }]} />
                  </div>
                </div>
              </li>
            );
          })}
          {!rows.length && (
            <li className="px-4 py-14 text-center">
              <p className={`text-sm font-medium ${NAVY}`}>No submissions match these filters</p>
              <button type="button" onClick={() => setFilters(DEFAULTS)} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                Clear filters
              </button>
            </li>
          )}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 xl:h-[50px] xl:py-0">
          <p className={`text-[13px] ${GREY}`}>
            Showing {range} of {total} queue submissions
          </p>
          <nav aria-label="Pagination" className="flex items-center gap-1 text-xs font-medium">
            <button type="button" disabled className="px-2 text-zinc-400">
              Previous
            </button>
            <button type="button" aria-current="page" className="size-7 rounded-lg bg-brand-accent font-semibold text-white">
              1
            </button>
            {!filtered && (
              <button type="button" onClick={samplePage} className={`size-7 rounded-lg hover:bg-zinc-50 cursor-pointer ${NAVY}`}>
                2
              </button>
            )}
            <button type="button" onClick={samplePage} disabled={filtered} className={`px-2 font-semibold ${filtered ? "text-zinc-400" : `${NAVY} cursor-pointer`}`}>
              Next
            </button>
          </nav>
        </div>
      </section>

      {/* Sync strip */}
      <section className="mt-[17px] flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FFF1F2] px-3.5 py-2 xl:h-[37px] xl:py-0">
        <p className="flex items-center gap-1.5 text-[13px] text-[#4B4B4B]">
          <ShieldCheck className="size-4 shrink-0 text-brand-accent" />
          Queue records synchronised with ISO/IEC 27001 tamper-evident operational log
        </p>
        <p className={`font-['Roboto_Mono',monospace] text-[11px] ${GREY}`}>
          Sync ID: {REVIEW_SYNC_ID} • UTC {REVIEW_SYNC_TIME}
        </p>
      </section>

      {publishing && (
        <ApprovePublishModal
          subtitle={`${publishing.id} • ${publishing.name}`}
          onClose={() => setPublishing(null)}
          onConfirm={() => {
            portalActions.setEventStatus([publishing.id], "published");
            portalActions.closeSubmission(publishing.id);
            toast.success(`${publishing.name} approved and published`, { description: "Sample only. Nothing goes live." });
          }}
        />
      )}
    </div>
  );
}

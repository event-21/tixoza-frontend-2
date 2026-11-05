"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowUpDown,
  Ban,
  BadgeCheck,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  ClipboardClock,
  Clock,
  Download,
  Gavel,
  Lock,
  RotateCw,
  Search,
  ShieldCheck,
  Store,
  TrendingUp,
} from "lucide-react";
import { OnboardOrganizerModal, ReactivateModal } from "@/components/portal/modals/AccountModals";
import { ExportDataModal } from "@/components/portal/modals/ExportDataModal";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import {
  ORGANIZER_KPIS,
  type DirectoryOrganizer,
  type OrganizerAccountStatus,
  type OrganizerTone,
  type VerificationStatus,
} from "@/data/organizerDirectory";
import { ORGANIZER_DIRECTORY } from "@/lib/organizer";
import { portalActions, usePortalStore } from "@/lib/portalStore";

const GREY = "text-[#6C6C6C]";
const CARD = "rounded-xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]";
const CONTROL = "h-[34px] rounded-md border border-slate-200 bg-slate-50 text-xs";
const OUTLINE_BTN = "flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-[#6C6C6C] hover:bg-slate-50 cursor-pointer";
const COLS = "xl:grid-cols-[48px_minmax(0,280fr)_minmax(0,120fr)_minmax(0,140fr)_minmax(0,150fr)_minmax(0,160fr)_minmax(0,159fr)_125px]";
// Thousands grouping as in the design (84,920), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");

type Filter<T extends string> = "all" | T;
type SortKey = "recent" | "oldest" | "name" | "bookings";

const DEFAULTS = {
  search: "",
  verification: "all" as Filter<VerificationStatus>,
  account: "all" as Filter<OrganizerAccountStatus>,
  year: "all" as Filter<"2025" | "2024">,
  sort: "recent" as SortKey,
};

const AVATAR: Record<OrganizerTone, string> = {
  rose: "bg-[#FFE4E6] text-[#BE123C]",
  slate: "bg-slate-100 text-slate-500",
  pink: "bg-[#FCE7F3] text-[#9D174D]",
  amber: "bg-[#FEF3C7] text-[#92400E]",
  blue: "bg-slate-200 text-slate-600",
};

const VERIFICATION: Record<VerificationStatus, { label: string; icon: React.ElementType; cls: string; noteCls: string }> = {
  pending: { label: "Pending Review", icon: Clock, cls: "border-amber-200 bg-amber-50 text-amber-700", noteCls: GREY },
  verified: { label: "Verified", icon: CircleCheck, cls: "border-emerald-200 bg-emerald-50 text-emerald-700", noteCls: GREY },
  rejected: { label: "Rejected", icon: CircleX, cls: "border-rose-200 bg-rose-50 text-rose-700", noteCls: "text-rose-600" },
};

const ACCOUNT: Record<OrganizerAccountStatus, { label: string; icon: React.ElementType; cls: string }> = {
  active: { label: "Active", icon: CircleCheck, cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  suspended: { label: "Suspended", icon: Ban, cls: "border-rose-200 bg-[#FFE4E6] text-rose-700" },
};

function Pill({ label, icon: Icon, cls }: { label: string; icon: React.ElementType; cls: string }) {
  return (
    <span className={`flex h-[26px] w-fit items-center gap-[5px] whitespace-nowrap rounded-full border px-[9px] text-xs font-medium ${cls}`}>
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}

function Kpi({ label, value, icon: Icon, iconCls, children }: { label: string; value: number; icon: React.ElementType; iconCls: string; children: React.ReactNode }) {
  return (
    <div className={`${CARD} relative px-4 pb-3 pt-[21px]`}>
      <span className={`absolute right-4 top-4 grid size-9 place-items-center rounded-md ${iconCls}`}>
        <Icon className="size-[18px]" />
      </span>
      <div className={`pr-11 text-xs font-medium uppercase leading-4 tracking-[0.06em] ${GREY}`}>{label}</div>
      <div className="mt-[7px] text-2xl font-bold leading-8 text-black">{fmt(value)}</div>
      <div className={`mt-3 flex min-h-[29px] flex-wrap items-center gap-x-1.5 border-t border-slate-100 pt-2 text-xs leading-4 ${GREY}`}>{children}</div>
    </div>
  );
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  icon: Icon = ChevronDown,
  className = "",
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  icon?: React.ElementType;
  className?: string;
}) {
  return (
    <span className={`relative flex items-center ${CONTROL} ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="size-full appearance-none rounded-md bg-transparent pl-3 pr-6 font-medium text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon className="pointer-events-none absolute right-2 size-3.5 text-slate-400" />
    </span>
  );
}

function OrganizerActions({ org, onReactivate }: { org: DirectoryOrganizer; onReactivate: () => void }) {
  const href = `${ORGANIZER_DIRECTORY}/${org.id}`;
  if (org.verification === "pending") {
    return (
      <Link href={href} className="flex h-7 items-center gap-1 whitespace-nowrap rounded-md bg-brand-accent px-[11px] text-xs font-medium text-white hover:bg-[#b23546]">
        <ShieldCheck className="size-3.5" /> Review KYC
      </Link>
    );
  }
  if (org.account === "suspended" && org.verification === "verified") {
    return (
      <button type="button" onClick={onReactivate} className={`${OUTLINE_BTN} h-[30px] whitespace-nowrap px-3`}>
        <Lock className="size-3.5" /> Reactivate
      </button>
    );
  }
  return (
    <Link href={href} className={`${OUTLINE_BTN} h-[30px] whitespace-nowrap px-3`}>
      View Details
    </Link>
  );
}

function PageButton({ children, active, disabled, outlined, onClick }: { children: React.ReactNode; active?: boolean; disabled?: boolean; outlined?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? "page" : undefined}
      className={`flex items-center justify-center gap-0.5 rounded-lg text-xs font-medium ${
        active
          ? "h-8 w-8 bg-brand-accent font-semibold text-white"
          : outlined
            ? `h-[30px] border border-[#E6EBF2] bg-white px-2.5 ${disabled ? "text-slate-400" : `${GREY} hover:bg-slate-50 cursor-pointer`}`
            : `h-8 min-w-8 px-1 ${GREY} hover:bg-slate-50 cursor-pointer`
      }`}
    >
      {children}
    </button>
  );
}

export function OrganizersView() {
  const router = useRouter();
  const organizers = usePortalStore((s) => s.organizers);
  const [modal, setModal] = useState<{ type: "reactivate"; org: DirectoryOrganizer } | { type: "onboard" | "export" } | null>(null);
  const [filters, setFilters] = useState(DEFAULTS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const set = <K extends keyof typeof DEFAULTS>(key: K, value: (typeof DEFAULTS)[K]) => setFilters((f) => ({ ...f, [key]: value }));

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const matches = organizers.filter(
      (o) =>
        (filters.verification === "all" || o.verification === filters.verification) &&
        (filters.account === "all" || o.account === filters.account) &&
        (filters.year === "all" || String(o.registeredYear) === filters.year) &&
        (!q || [o.name, o.email, o.id].some((v) => v.toLowerCase().includes(q))),
    );
    if (filters.sort === "oldest") return matches.reverse();
    if (filters.sort === "name") return matches.sort((a, b) => a.name.localeCompare(b.name));
    if (filters.sort === "bookings") return matches.sort((a, b) => b.bookings - a.bookings);
    return matches;
  }, [filters, organizers]);

  // Unfiltered, the eight rows stand for the whole sample total; a filter can only search those eight.
  const filtered = filters.search.trim() !== "" || filters.verification !== "all" || filters.account !== "all" || filters.year !== "all";
  const total = filtered ? rows.length : ORGANIZER_KPIS.total;
  const pages = filtered ? 1 : Math.ceil(total / rowsPerPage);
  const allSelected = rows.length > 0 && rows.every((o) => selected.has(o.id));

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(rows.map((o) => o.id)));
  const reset = () => {
    setFilters(DEFAULTS);
    setSelected(new Set());
  };
  const samplePage = () => toast("Only page 1 has sample data", { description: "The other pages load once the admin APIs are connected." });
  const exportList = rows.some((o) => selected.has(o.id)) ? rows.filter((o) => selected.has(o.id)) : rows;
  const menuItems = (o: DirectoryOrganizer) => [
    { label: "View details", onSelect: () => router.push(`${ORGANIZER_DIRECTORY}/${o.id}`) },
    ...(o.account === "suspended" ? [{ label: "Reactivate", onSelect: () => setModal({ type: "reactivate", org: o }) }] : []),
    { label: "Export", onSelect: () => setModal({ type: "export" }) },
  ];

  return (
    <div className="min-h-[calc(100vh-116px)] bg-white px-4 pb-[57px] pt-6 font-['Roboto',sans-serif] sm:px-8">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[720px]">
          <nav aria-label="Breadcrumb" className={`flex items-center gap-1 text-xs leading-4 ${GREY}`}>
            Platform Ops
            <ChevronRight className="size-3" />
            <span className="font-medium text-brand-accent">Organizers</span>
            <ChevronRight className="size-3" />
            Directory &amp; Compliance
          </nav>
          <div className="mt-[5px] flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-slate-900">Organizer Management</h1>
            <span className="rounded-full border border-[#FFE4E6] bg-[#FFF1F2] px-[11px] text-xs font-medium leading-6 text-brand-accent">{fmt(ORGANIZER_KPIS.total)} Profiles Registered</span>
          </div>
          <p className={`mt-1.5 text-sm leading-5 ${GREY}`}>
            Supervise organizer organizations, evaluate KYC compliance documents, verify GSTIN status, and control catalog publishing access.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button type="button" onClick={() => setModal({ type: "export" })} className={`${OUTLINE_BTN} h-[34px] px-3.5 shadow-sm`}>
            <Download className="size-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => setModal({ type: "onboard" })}
            className="flex h-8 items-center gap-1.5 rounded-md bg-brand-accent px-4 text-xs font-medium text-white hover:bg-[#b23546] cursor-pointer"
          >
            <Store className="size-4" /> Onboard Organizer
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="mt-[23px] grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Organizer metrics">
        <Kpi label="Total Organizers" value={ORGANIZER_KPIS.total} icon={Building2} iconCls="bg-[#FFF1F2] text-[#9F1239]">
          <span className="flex items-center gap-0.5 font-semibold text-emerald-700">
            <TrendingUp className="size-3.5" />+{ORGANIZER_KPIS.addedThisWeek} this week
          </span>
          <span aria-hidden>•</span> Global platform entities
        </Kpi>
        <Kpi label="Active Organizers" value={ORGANIZER_KPIS.active} icon={BadgeCheck} iconCls="bg-emerald-50 text-emerald-700">
          <b className="font-semibold text-black">{ORGANIZER_KPIS.activePercent}%</b>
          <span aria-hidden>•</span> Catalog publishing enabled
        </Kpi>
        <Kpi label="Pending Verification" value={ORGANIZER_KPIS.pendingVerification} icon={ClipboardClock} iconCls="bg-amber-50 text-[#B45309]">
          <b className="font-semibold text-[#B45309]">! Action Required</b>
          <span aria-hidden>•</span> KYC review queue
        </Kpi>
        <Kpi label="Suspended Organizers" value={ORGANIZER_KPIS.suspended} icon={Gavel} iconCls="bg-[#FFF1F2] text-[#BE123C]">
          <span className="flex items-center gap-0.5 font-semibold text-[#BE123C]">
            <Ban className="size-3.5" /> Policy Hold
          </span>
          <span aria-hidden>•</span> Breach &amp; payout lock
        </Kpi>
      </section>

      {/* Filters */}
      <section className={`${CARD} mt-6 px-3.5 pb-[14px] pt-3.5`} aria-label="Filter organizers">
        <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap">
          <label className={`flex w-full items-center gap-2 px-3 xl:w-[441px] xl:shrink-0 xl:mr-1 ${CONTROL}`}>
            <Search className="size-4 shrink-0 text-slate-400" />
            <span className="sr-only">Search organizers</span>
            <input
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
              placeholder="Search by organizer name, email, or organizer ID..."
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 outline-none placeholder:text-slate-400"
            />
          </label>
          <FilterSelect
            label="Verification"
            value={filters.verification}
            onChange={(v) => set("verification", v)}
            className="min-w-[150px] flex-1 xl:w-[132px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Verification: All" },
              { value: "pending", label: "Verification: Pending" },
              { value: "verified", label: "Verification: Verified" },
              { value: "rejected", label: "Verification: Rejected" },
            ]}
          />
          <FilterSelect
            label="Account status"
            value={filters.account}
            onChange={(v) => set("account", v)}
            className="min-w-[150px] flex-1 xl:w-[149px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Account Status: All" },
              { value: "active", label: "Account Status: Active" },
              { value: "suspended", label: "Account Status: Suspended" },
            ]}
          />
          <FilterSelect
            label="Registered"
            value={filters.year}
            onChange={(v) => set("year", v)}
            className="min-w-[150px] flex-1 xl:w-[155px] xl:min-w-0 xl:flex-none"
            options={[
              { value: "all", label: "Registered: All Time" },
              { value: "2025", label: "Registered: 2025" },
              { value: "2024", label: "Registered: 2024" },
            ]}
          />
          <FilterSelect
            label="Sort"
            value={filters.sort}
            onChange={(v) => set("sort", v)}
            icon={ArrowUpDown}
            className="min-w-[150px] flex-1 xl:min-w-0"
            options={[
              { value: "recent", label: "Sort: Recent First" },
              { value: "oldest", label: "Sort: Oldest First" },
              { value: "name", label: "Sort: Name A–Z" },
              { value: "bookings", label: "Sort: Most Bookings" },
            ]}
          />
          <button type="button" onClick={reset} className="flex h-[34px] items-center gap-[3px] rounded-md border border-slate-200 bg-white px-[11px] text-xs font-medium text-[#6C6C6C] hover:bg-slate-50 cursor-pointer">
            <RotateCw className="size-3.5" /> Reset
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1 text-xs leading-4">
          <p className={GREY} aria-live="polite">
            Showing <b className="font-semibold text-slate-900">{rows.length ? `1–${rows.length}` : "0"}</b> of <b className="font-semibold text-slate-900">{fmt(total)}</b> organizers
          </p>
          <span className="flex items-center gap-1.5 font-medium text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Settlement Engine v2.4 Live
          </span>
        </div>
      </section>

      {/* Table */}
      <section className={`${CARD} mt-6 overflow-hidden`} aria-label="Organizers">
        <div className={`hidden h-[58px] items-center border-b-2 border-[#EDF1F6] bg-slate-50 px-4 text-xs font-semibold uppercase leading-4 tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
          <input type="checkbox" aria-label="Select all organizers" checked={allSelected} onChange={toggleAll} className="size-4 accent-brand-accent" />
          <span>Organizer</span>
          <span>Organizer ID</span>
          <span>Events Hosted</span>
          <span>Total Bookings</span>
          <span className="w-20">Verification Status</span>
          <span className="w-20">Account Status</span>
          <span>Actions</span>
        </div>
        <ul>
          {rows.map((o) => (
            <li
              key={o.id}
              className={`grid grid-cols-[28px_1fr_auto] items-center gap-x-2 gap-y-2 border-b-2 border-slate-50 px-4 py-3 last:border-b-0 xl:gap-0 xl:py-[14px] ${COLS} ${
                o.account === "suspended" && o.verification === "verified" ? "bg-[#FFFBFB]" : ""
              }`}
            >
              <input type="checkbox" aria-label={`Select ${o.name}`} checked={selected.has(o.id)} onChange={() => toggle(o.id)} className="size-4 accent-brand-accent" />
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-md text-xs font-bold ${AVATAR[o.tone]}`}>{o.initials}</span>
                <div className="min-w-0 xl:max-w-[200px]">
                  <Link href={`${ORGANIZER_DIRECTORY}/${o.id}`} className="block text-sm font-semibold leading-5 text-black hover:text-brand-accent">
                    {o.name}
                  </Link>
                  <div className={`truncate text-xs leading-[19px] ${GREY}`}>{o.email}</div>
                </div>
              </div>
              <RowMenu label={`More actions for ${o.name}`} items={menuItems(o)} className="col-start-3 row-start-1 size-6 xl:hidden" />
              <div className="col-span-3 grid grid-cols-2 items-start gap-x-4 gap-y-3 pl-9 sm:grid-cols-4 xl:contents">
                <span className={`col-span-2 w-fit rounded bg-slate-100 px-2 font-['Roboto_Mono',monospace] text-xs leading-[22px] sm:col-span-4 xl:col-span-1 ${GREY}`}>{o.id}</span>
                <div className="xl:max-w-[108px]">
                  <div className="text-xs font-semibold leading-[18px] text-black">{fmt(o.events)} events</div>
                  <div className={`text-[11px] leading-[16.5px] ${o.newApplicant ? "font-medium text-[#9F1239]" : GREY}`}>{o.eventsNote}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold leading-[18px] text-black">{fmt(o.bookings)} bookings</div>
                  <div className={`text-[11px] leading-4 ${o.gmvMuted ? GREY : "font-medium text-[#BE123C]"}`}>{o.gmv} GMV</div>
                </div>
                <div>
                  <Pill {...VERIFICATION[o.verification]} />
                  {o.verificationNote && <div className={`mt-[3px] whitespace-nowrap text-[11px] leading-[18px] ${VERIFICATION[o.verification].noteCls}`}>{o.verificationNote}</div>}
                </div>
                <div>
                  <Pill {...ACCOUNT[o.account]} />
                  {o.accountNote && <div className="mt-[3px] whitespace-nowrap text-[11px] leading-[18px] text-rose-600">{o.accountNote}</div>}
                </div>
                <div className="col-span-2 flex items-center justify-end gap-4 sm:col-span-4 xl:col-span-1 xl:-mr-2">
                  <OrganizerActions org={o} onReactivate={() => setModal({ type: "reactivate", org: o })} />
                  <RowMenu label={`More actions for ${o.name}`} items={menuItems(o)} className="hidden size-4 xl:grid" />
                </div>
              </div>
            </li>
          ))}
          {!rows.length && (
            <li className="px-4 py-14 text-center">
              <p className="text-sm font-medium text-slate-900">No organizers match these filters</p>
              <button type="button" onClick={reset} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                Reset filters
              </button>
            </li>
          )}
        </ul>

        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 lg:h-16 lg:flex-row lg:items-center lg:justify-between lg:py-0">
          <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-xs ${GREY}`}>
            <span>
              Showing <b className="font-semibold text-slate-900">{rows.length ? 1 : 0}</b> to <b className="font-semibold text-slate-900">{rows.length}</b> of{" "}
              <b className="font-semibold text-slate-900">{fmt(total)}</b> entries
            </span>
            <label className="flex items-center gap-1.5">
              Rows per page:
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                className="h-[25px] w-[51px] appearance-none rounded border border-slate-200 bg-slate-50 pl-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>
          </div>
          <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
            <PageButton outlined disabled>
              <ChevronLeft className="size-3.5" /> Previous
            </PageButton>
            <PageButton active>1</PageButton>
            {pages > 1 && (
              <>
                <PageButton onClick={samplePage}>2</PageButton>
                <PageButton onClick={samplePage}>3</PageButton>
                <span className={`px-1 text-xs ${GREY}`} aria-hidden>
                  ...
                </span>
                <PageButton onClick={samplePage}>{fmt(pages)}</PageButton>
              </>
            )}
            <PageButton outlined disabled={pages === 1} onClick={samplePage}>
              Next <ChevronRight className="size-3.5" />
            </PageButton>
          </nav>
        </div>
      </section>

      {modal?.type === "onboard" && <OnboardOrganizerModal onClose={() => setModal(null)} />}
      {modal?.type === "reactivate" && (
        <ReactivateModal
          subtitle={`${modal.org.name} • ${modal.org.id}`}
          suspendedOn="Sample record"
          reason={modal.org.accountNote ?? modal.org.verificationNote ?? "—"}
          onClose={() => setModal(null)}
          onConfirm={() => {
            portalActions.reactivateOrganizer(modal.org.id);
            toast.success(`${modal.org.name} reactivated`);
          }}
        />
      )}
      {modal?.type === "export" && (
        <ExportDataModal
          filename="tixoza-organizers-sample.csv"
          total={exportList === rows ? total : exportList.length}
          onClose={() => setModal(null)}
          rows={[
            ["Organizer ID", "Name", "Email", "Events", "Bookings", "GMV", "Verification", "Account status"],
            ...exportList.map((o) => [o.id, o.name, o.email, o.events, o.bookings, o.gmv, o.verification, o.account]),
          ]}
        />
      )}
    </div>
  );
}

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
  ClipboardClock,
  Clock,
  Download,
  Gavel,
  Lock,
  RotateCw,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Dropdown } from "@/components/ui/Dropdown";
import { ReactivateModal, SuspendUserModal } from "@/components/portal/modals/AccountModals";
import { BACKEND_PENDING, DataState } from "@/components/portal/ui/DataState";
import { Bone } from "@/components/ui/skeletons";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { downloadCsv } from "@/lib/csv";
import { ADMIN_ORGANIZERS } from "@/lib/organizer";
import { displayId, initialsOf, joinYears, organizerName, pageWindow, percentOf, PERSON_SORTERS, toneIndex, verificationOf, type Person, type SortKey } from "@/lib/portal/peopleAdapters";
import { useAdminUsers, useAdminUserStats } from "@/lib/portal/peopleQueries";
import { startNavigationProgress } from "@/components/layouts/NavigationProgress";

const GREY = "text-body";
const CARD = "rounded-xl border border-slate-200 bg-surface shadow-[0_1px_3px_rgba(15,23,42,0.04)]";
const CONTROL = "h-[34px] rounded-md border border-slate-200 bg-slate-50 text-xs";
const OUTLINE_BTN = "flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-surface text-xs font-medium text-body hover:bg-slate-50 cursor-pointer";
const COLS = "xl:grid-cols-[48px_minmax(0,280fr)_minmax(0,120fr)_minmax(0,140fr)_minmax(0,150fr)_minmax(0,160fr)_minmax(0,159fr)_125px]";
// Thousands grouping as in the design (84,920), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");

type Filter<T extends string> = "all" | T;

const ORGANIZERS = { role: "organizer" };

const DEFAULTS = {
  search: "",
  account: "all" as Filter<Person["status"]>,
  verification: "all" as Filter<NonNullable<ReturnType<typeof verificationOf>>>,
  year: "all",
  sort: "recent" as SortKey,
};

const AVATAR = ["bg-hex-ffe4e6 text-primary-dark", "bg-slate-100 text-slate-500", "bg-hex-fce7f3 text-hex-9d174d", "bg-hex-fef3c7 text-hex-92400e", "bg-slate-200 text-slate-600"];

const VERIFICATION: Record<NonNullable<ReturnType<typeof verificationOf>>, { label: string; icon: React.ElementType; cls: string }> = {
  pending: { label: "Pending Review", icon: Clock, cls: "border-amber-200 bg-amber-50 text-amber-700" },
  verified: { label: "Verified", icon: CircleCheck, cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejected", icon: Ban, cls: "border-rose-200 bg-hex-ffe4e6 text-rose-700" },
};

const ACCOUNT: Record<Person["status"], { label: string; icon: React.ElementType; cls: string }> = {
  active: { label: "Active", icon: CircleCheck, cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  suspended: { label: "Suspended", icon: Ban, cls: "border-rose-200 bg-hex-ffe4e6 text-rose-700" },
};

const orgId = (o: Person) => displayId("ORG", o.id);
const orgHref = (o: Person) => `${ADMIN_ORGANIZERS}/${encodeURIComponent(o.id)}`;

function exportOrganizers(list: Person[]) {
  if (!list.length) return toast("Nothing to export");
  downloadCsv("tixoza-organizers.csv", [
    ["User ID", "Contact", "Email", "Registered", "Account status"],
    ...list.map((o) => [o.id, o.name, o.email, o.registeredDate, o.status]),
  ]);
  toast.success(`Exported ${list.length} ${list.length === 1 ? "row" : "rows"}`);
}

function Pill({ label, icon: Icon, cls }: { label: string; icon: React.ElementType; cls: string }) {
  return (
    <span className={`flex h-[26px] w-fit items-center gap-[5px] whitespace-nowrap rounded-full border px-[9px] text-xs font-medium ${cls}`}>
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}

function Kpi({ label, value, icon: Icon, iconCls, loading, children }: { label: string; value: number | null; icon: React.ElementType; iconCls: string; loading?: boolean; children: React.ReactNode }) {
  return (
    <div className={`${CARD} relative px-4 pb-3 pt-[21px]`}>
      <span className={`absolute right-4 top-4 grid size-9 place-items-center rounded-md ${iconCls}`}>
        <Icon className="size-[18px]" />
      </span>
      <div className={`pr-11 text-xs font-medium uppercase leading-4 tracking-[0.06em] ${GREY}`}>{label}</div>
      <div className="mt-[7px] text-2xl font-bold leading-8 text-foreground">{loading ? <Bone className="h-8 w-16" /> : value === null ? "—" : fmt(value)}</div>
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
  disabled,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  icon?: React.ElementType;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <span className={`flex ${className}`} title={disabled ? BACKEND_PENDING : undefined}>
      <Dropdown
        aria-label={label}
        value={value}
        disabled={disabled}
        onValueChange={(v) => onChange(v as T)}
        options={options}
        icon={Icon === ChevronDown ? undefined : Icon}
        className={`pl-3 pr-2 font-medium text-slate-700 data-[popup-open]:border-brand-accent ${CONTROL}`}
      />
    </span>
  );
}

function OrganizerActions({ org, onReactivate }: { org: Person; onReactivate: () => void }) {
  const href = orgHref(org);
  if (verificationOf(org) === "pending") {
    return (
      <Link href={href} className="flex h-7 items-center gap-1 whitespace-nowrap rounded-md bg-brand-accent dark:bg-[#c73f50] px-[11px] text-xs font-medium text-white hover:bg-hex-b23546">
        <ShieldCheck className="size-3.5" /> Review KYC
      </Link>
    );
  }
  if (org.status === "suspended") {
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
          ? "h-8 w-8 bg-brand-accent dark:bg-[#c73f50] font-semibold text-white"
          : outlined
            ? `h-[30px] border border-hex-e6ebf2 bg-surface px-2.5 ${disabled ? "text-slate-400" : `${GREY} hover:bg-slate-50 cursor-pointer`}`
            : `h-8 min-w-8 px-1 ${GREY} hover:bg-slate-50 cursor-pointer`
      }`}
    >
      {children}
    </button>
  );
}

export function OrganizersView() {
  const router = useRouter();
  const query = useAdminUsers(ORGANIZERS);
  const organizers = useMemo(() => query.data ?? [], [query.data]);
  const [modal, setModal] = useState<{ type: "reactivate" | "suspend"; org: Person } | null>(null);
  const [filters, setFilters] = useState(DEFAULTS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const set = <K extends keyof typeof DEFAULTS>(key: K, value: (typeof DEFAULTS)[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return organizers
      .filter(
        (o) =>
          (filters.account === "all" || o.status === filters.account) &&
          (filters.verification === "all" || verificationOf(o) === filters.verification) &&
          (filters.year === "all" || String(o.registeredYear) === filters.year) &&
          (!q || [o.name, o.email, o.id, orgId(o)].some((v) => v.toLowerCase().includes(q))),
      )
      .sort(PERSON_SORTERS[filters.sort]);
  }, [filters, organizers]);

  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / rowsPerPage));
  const current = Math.min(page, pages);
  const firstRow = (current - 1) * rowsPerPage;
  const pageRows = rows.slice(firstRow, firstRow + rowsPerPage);
  // List rows carry the organizer profile (verified, published), so no per-row detail call is needed.
  const visible = pageRows;
  const allSelected = visible.length > 0 && visible.every((o) => selected.has(o.id));
  const loaded = query.isSuccess;
  const suspended = organizers.filter((o) => o.status === "suspended").length;
  const active = organizers.length - suspended;
  const stats = useAdminUserStats();

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const next = new Set(s);
      for (const o of visible) {
        if (allSelected) next.delete(o.id);
        else next.add(o.id);
      }
      return next;
    });
  const reset = () => {
    setFilters(DEFAULTS);
    setSelected(new Set());
    setPage(1);
  };
  const exportList = rows.some((o) => selected.has(o.id)) ? rows.filter((o) => selected.has(o.id)) : rows;
  const menuItems = (o: Person) => [
    { label: "View details", onSelect: () => {
        startNavigationProgress(orgHref(o));
        router.push(orgHref(o));
      } },
    o.status === "suspended" ? { label: "Reactivate", onSelect: () => setModal({ type: "reactivate", org: o }) } : { label: "Suspend", danger: true, onSelect: () => setModal({ type: "suspend", org: o }) },
    { label: "Export", onSelect: () => exportOrganizers([o]) },
  ];

  return (
    <div className="min-h-[calc(100vh-116px)] bg-surface px-4 pb-[57px] pt-6 font-['Roboto',sans-serif] sm:px-8">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[720px]">
          <nav aria-label="Breadcrumb" className={`flex items-center gap-1 text-xs leading-4 ${GREY}`}>
            Platform
            <ChevronRight className="size-3" />
            <span className="font-medium text-brand-accent">Organizers</span>
            <ChevronRight className="size-3" />
            Directory &amp; Compliance
          </nav>
          <div className="mt-[5px] flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold leading-[30px] tracking-tight text-slate-900">Organizer Management</h1>
            <span className="rounded-full border border-hex-ffe4e6 bg-blush px-[11px] text-xs font-medium leading-6 text-brand-accent">{query.isPending ? <Bone className="inline-block h-3 w-8 align-middle" /> : loaded ? fmt(organizers.length) : "—"} Profiles Registered</span>
          </div>
          <p className={`mt-1.5 text-sm leading-5 ${GREY}`}>
            Supervise organizer organizations, evaluate KYC compliance documents, verify GSTIN status, and control catalog publishing access.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <button type="button" onClick={() => exportOrganizers(exportList)} className={`${OUTLINE_BTN} h-[34px] px-3.5 shadow-sm`}>
            <Download className="size-3.5" /> Export CSV
          </button>
          <button
            type="button"
            disabled
            title={BACKEND_PENDING}
            className="flex h-8 items-center gap-1.5 rounded-md bg-brand-accent dark:bg-[#c73f50] px-4 text-xs font-medium text-white opacity-50 cursor-not-allowed"
          >
            <Store className="size-4" /> Onboard Organizer
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="mt-[23px] grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="Organizer metrics">
        <Kpi label="Total Organizers" loading={query.isPending} value={loaded ? organizers.length : null} icon={Building2} iconCls="bg-blush text-hex-9f1239">
          Global platform entities
        </Kpi>
        <Kpi label="Active Organizers" loading={query.isPending} value={loaded ? active : null} icon={BadgeCheck} iconCls="bg-emerald-50 text-emerald-700">
          <b className="font-semibold text-foreground">{percentOf(active, organizers.length)}</b>
          <span aria-hidden>•</span> Accounts not suspended
        </Kpi>
        <Kpi label="Pending Verification" loading={stats.isPending} value={stats.data?.pending_verification ?? null} icon={ClipboardClock} iconCls="bg-amber-50 text-hex-b45309">
          Awaiting KYC review
        </Kpi>
        <Kpi label="Suspended Organizers" loading={query.isPending} value={loaded ? suspended : null} icon={Gavel} iconCls="bg-blush text-primary-dark">
          <span className="flex items-center gap-0.5 font-semibold text-primary-dark">
            <Ban className="size-3.5" /> {percentOf(suspended, organizers.length)}
          </span>
          <span aria-hidden>•</span> of organizers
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
              placeholder="Search by name, email, or organizer ID..."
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
            options={[{ value: "all", label: "Registered: All Time" }, ...joinYears(organizers).map((y) => ({ value: String(y), label: `Registered: ${y}` }))]}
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
            ]}
          />
          <button type="button" onClick={reset} className="flex h-[34px] items-center gap-[3px] rounded-md border border-slate-200 bg-surface px-[11px] text-xs font-medium text-body hover:bg-slate-50 cursor-pointer">
            <RotateCw className="size-3.5" /> Reset
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1 text-xs leading-4">
          <p className={GREY} aria-live="polite">
            Showing <b className="font-semibold text-slate-900">{total ? `${fmt(firstRow + 1)}–${fmt(firstRow + visible.length)}` : "0"}</b> of <b className="font-semibold text-slate-900">{fmt(total)}</b> organizers
          </p>
        </div>
      </section>

      {/* Table */}
      <section className={`${CARD} mt-6 overflow-hidden`} aria-label="Organizers">
        <DataState query={query} empty={!organizers.length} emptyLabel="No organizers yet">
        <div className={`hidden h-[58px] items-center border-b-2 border-hex-edf1f6 bg-slate-50 px-4 text-xs font-semibold uppercase leading-4 tracking-[0.06em] ${GREY} xl:grid ${COLS}`}>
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
          {visible.map((o) => {
            const verification = verificationOf(o);
            return (
              <li
                key={o.id}
                className={`grid grid-cols-[28px_1fr_auto] items-center gap-x-2 gap-y-2 border-b-2 border-slate-50 px-4 py-3 last:border-b-0 xl:gap-0 xl:py-[14px] ${COLS} ${
                  o.status === "suspended" && verification === "verified" ? "bg-hex-fffbfb" : ""
                }`}
              >
                <input type="checkbox" aria-label={`Select ${organizerName(o)}`} checked={selected.has(o.id)} onChange={() => toggle(o.id)} className="size-4 accent-brand-accent" />
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-md text-xs font-bold ${AVATAR[toneIndex(o.id, AVATAR.length)]}`}>{initialsOf(organizerName(o))}</span>
                  <div className="min-w-0 xl:max-w-[200px]">
                    <Link href={orgHref(o)} className="block text-sm font-semibold leading-5 text-foreground hover:text-brand-accent">
                      {organizerName(o)}
                    </Link>
                    <div className={`truncate text-xs leading-[19px] ${GREY}`}>{o.email}</div>
                  </div>
                </div>
                <RowMenu label={`More actions for ${organizerName(o)}`} items={menuItems(o)} className="col-start-3 row-start-1 size-6 xl:hidden" />
                <div className="col-span-3 grid grid-cols-2 items-start gap-x-4 gap-y-3 pl-9 sm:grid-cols-4 xl:contents">
                  <span className={`col-span-2 w-fit rounded bg-slate-100 px-2 font-['Roboto_Mono',monospace] text-xs leading-[22px] sm:col-span-4 xl:col-span-1 ${GREY}`}>{orgId(o)}</span>
                  <div className="text-xs font-semibold leading-[18px] text-foreground xl:max-w-[108px]" title={BACKEND_PENDING}>
                    {o.organizer?.events == null ? "—" : `${fmt(o.organizer.events)} ${o.organizer.events === 1 ? "event" : "events"}`}
                  </div>
                  <div className="text-xs font-semibold leading-[18px] text-foreground">
                    {o.bookings === null ? "—" : `${fmt(o.bookings)} ${o.bookings === 1 ? "booking" : "bookings"}`}
                  </div>
                  <div>{verification ? <Pill {...VERIFICATION[verification]} /> : <span className={`text-xs ${GREY}`}>—</span>}</div>
                  <div>
                    <Pill {...ACCOUNT[o.status]} />
                  </div>
                  <div className="col-span-2 flex items-center justify-end gap-4 sm:col-span-4 xl:col-span-1 xl:-mr-2">
                    <OrganizerActions org={o} onReactivate={() => setModal({ type: "reactivate", org: o })} />
                    <RowMenu label={`More actions for ${organizerName(o)}`} items={menuItems(o)} className="hidden size-4 xl:grid" />
                  </div>
                </div>
              </li>
            );
          })}
          {!visible.length && (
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
              Showing <b className="font-semibold text-slate-900">{total ? fmt(firstRow + 1) : 0}</b> to <b className="font-semibold text-slate-900">{fmt(firstRow + visible.length)}</b> of{" "}
              <b className="font-semibold text-slate-900">{fmt(total)}</b> entries
            </span>
            <label className="flex items-center gap-1.5">
              Rows per page:
              <Dropdown
                aria-label="Rows per page"
                value={String(rowsPerPage)}
                onValueChange={(v) => {
                  setRowsPerPage(Number(v));
                  setPage(1);
                }}
                options={[10, 25, 50].map((n) => ({ value: String(n), label: String(n) }))}
                className="h-[26px] w-[64px] gap-1 rounded border border-slate-200 bg-slate-50 pl-2 pr-1.5 text-xs"
                popupClassName="min-w-[80px]"
              />
            </label>
          </div>
          <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
            <PageButton outlined disabled={current === 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft className="size-3.5" /> Previous
            </PageButton>
            {pageWindow(current, pages).map((n, i) =>
              n === "gap" ? (
                <span key={`gap-${i}`} className={`px-1 text-xs ${GREY}`} aria-hidden>
                  ...
                </span>
              ) : (
                <PageButton key={n} active={n === current} onClick={() => setPage(n)}>
                  {fmt(n)}
                </PageButton>
              ),
            )}
            <PageButton outlined disabled={current === pages} onClick={() => setPage(current + 1)}>
              Next <ChevronRight className="size-3.5" />
            </PageButton>
          </nav>
        </div>
        </DataState>
      </section>

      {modal?.type === "reactivate" && <ReactivateModal user={modal.org} onClose={() => setModal(null)} />}
      {modal?.type === "suspend" && <SuspendUserModal user={modal.org} onClose={() => setModal(null)} />}
    </div>
  );
}

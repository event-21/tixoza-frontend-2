"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Download,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { PasswordResetModal, ReactivateModal, SuspendUserModal } from "@/components/portal/modals/AccountModals";
import { DataState } from "@/components/portal/ui/DataState";
import { RowMenu } from "@/components/portal/ui/RowMenu";
import { downloadCsv } from "@/lib/csv";
import { ADMIN_USERS } from "@/lib/organizer";
import { displayId, joinYears, newThisMonth, pageWindow, percentOf, PERSON_SORTERS, toneIndex, type Person, type SortKey } from "@/lib/portal/peopleAdapters";
import { useAdminUsers, useAdminUserStats } from "@/lib/portal/peopleQueries";
import { useCurrentUser } from "@/lib/session";

const NAVY = "text-[#131B2E]";
const GREY = "text-[#6C6C6C]";
const FILTER = "h-[34px] rounded-lg bg-[#FFF1F2] text-sm";
// Thousands grouping as in the design (148,290), not lakh grouping.
const fmt = (n: number) => n.toLocaleString("en-US");

type StatusFilter = "all" | Person["status"];

const DEFAULTS = { search: "", status: "all" as StatusFilter, year: "all", sort: "recent" as SortKey };

const AVATAR = ["bg-[#6B0F2A] text-white", "bg-[#FFDADC] text-[#BA1A1A]", "bg-[#FFDADC] text-[#6B0F2A]", "bg-[#F0E0E3] text-[#4A3A3F]"];

const userId = (u: Person) => displayId("USR", u.id);
const userHref = (u: Person) => `${ADMIN_USERS}/${encodeURIComponent(u.id)}`;

function exportUsers(list: Person[]) {
  if (!list.length) return toast("Nothing to export");
  downloadCsv("tixoza-users.csv", [
    ["User ID", "Name", "Email", "Role", "Registered", "Bookings", "GMV", "Status"],
    ...list.map((u) => [u.id, u.name, u.email, u.role, `${u.registeredDate} ${u.registeredTime}`.trim(), u.bookings ?? "", u.gmv ?? "", u.status]),
  ]);
  toast.success(`Exported ${list.length} ${list.length === 1 ? "row" : "rows"}`);
}

function Kpi({
  label,
  value,
  icon: Icon,
  iconCls,
  stripCls = "",
  children,
}: {
  label: string;
  value: number | null;
  icon: React.ElementType;
  iconCls: string;
  stripCls?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative rounded-xl border border-[#D3D3D3] bg-white px-4 pb-[19px] pt-[21px] sm:px-[19px]">
      <span className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full sm:right-[19px] sm:top-[19px] sm:size-11 ${iconCls}`}>
        <Icon className="size-[18px] sm:size-5" />
      </span>
      <div className={`text-[11px] font-medium uppercase leading-[14px] tracking-[0.06em] ${GREY}`}>{label}</div>
      <div className="mt-[5px] text-[27px] font-bold leading-10 tracking-tight text-black sm:text-[36px]">{value === null ? "—" : fmt(value)}</div>
      <div className={`mt-[17px] flex h-8 items-center gap-1.5 rounded-lg bg-[#F0F3FF] px-2.5 pt-2 text-[11px] ${GREY} ${stripCls}`}>{children}</div>
    </div>
  );
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  icon: Icon,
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
    <span className={`relative flex items-center ${FILTER} ${className}`}>
      {Icon && <Icon className="pointer-events-none absolute left-3.5 size-4 text-brand-accent" />}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={`size-full appearance-none rounded-lg bg-transparent pr-6 font-medium text-[#131B2E] outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${Icon ? "pl-[35px]" : "pl-3.5"}`}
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

function StatusBadge({ user }: { user: Person }) {
  if (user.status === "active") {
    return (
      <span className="flex h-[26px] w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-[9px] text-xs font-semibold text-emerald-700">
        <span className="size-1.5 rounded-full bg-emerald-600" />
        Active
      </span>
    );
  }
  return (
    <span className="flex h-[26px] w-fit items-center gap-1.5 rounded-full bg-[#FFDADC] px-[9px] text-xs font-semibold text-[#BA1A1A]">
      <span className="size-1.5 rounded-full bg-[#BA1A1A]" />
      Suspended
    </span>
  );
}

function PageButton({ children, active, disabled, onClick }: { children: React.ReactNode; active?: boolean; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? "page" : undefined}
      className={`grid place-items-center rounded-lg text-[13px] font-semibold ${
        active ? "h-8 min-w-8 bg-brand-accent px-2 text-white" : `h-[30px] min-w-[31px] px-3 ${disabled ? "bg-[#FFF7F7] text-zinc-400" : "bg-white text-[#131B2E] hover:bg-zinc-50 cursor-pointer"}`
      }`}
    >
      {children}
    </button>
  );
}

export function UsersView() {
  const router = useRouter();
  const query = useAdminUsers();
  const meId = String(useCurrentUser().data?.id ?? "");
  const users = useMemo(() => query.data ?? [], [query.data]);
  const [modal, setModal] = useState<{ type: "suspend" | "reactivate" | "reset"; user: Person } | null>(null);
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
    return users
      .filter(
        (u) =>
          (filters.status === "all" || u.status === filters.status) &&
          (filters.year === "all" || String(u.registeredYear) === filters.year) &&
          (!q || [u.name, u.email, u.id, userId(u)].some((v) => v.toLowerCase().includes(q))),
      )
      .sort(PERSON_SORTERS[filters.sort]);
  }, [filters, users]);

  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / rowsPerPage));
  const current = Math.min(page, pages);
  const firstRow = (current - 1) * rowsPerPage;
  const visible = rows.slice(firstRow, firstRow + rowsPerPage);
  const allSelected = visible.length > 0 && visible.every((u) => selected.has(u.id));
  // Platform-wide counts come from `admins/users/stats/`; the list is the fallback while it loads or if it fails.
  const stats = useAdminUserStats().data;
  const totalUsers = stats?.total ?? users.length;
  const suspended = stats?.suspended ?? users.filter((u) => u.status === "suspended").length;
  const active = stats?.active ?? users.length - suspended;
  const loaded = query.isSuccess || !!stats;

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((s) => {
      const next = new Set(s);
      for (const u of visible) {
        if (allSelected) next.delete(u.id);
        else next.add(u.id);
      }
      return next;
    });
  const reset = () => {
    setFilters(DEFAULTS);
    setSelected(new Set());
    setPage(1);
  };
  const exportList = rows.some((u) => selected.has(u.id)) ? rows.filter((u) => selected.has(u.id)) : rows;
  const menuItems = (u: Person) => [
    { label: "View details", onSelect: () => router.push(userHref(u)) },
    // An admin suspending themselves would lock the session that could undo it.
    ...(u.status === "active"
      ? u.id === meId
        ? []
        : [{ label: "Suspend", danger: true, onSelect: () => setModal({ type: "suspend", user: u }) }]
      : [{ label: "Reactivate", onSelect: () => setModal({ type: "reactivate", user: u }) }]),
    { label: "Reset password", onSelect: () => setModal({ type: "reset", user: u }) },
    { label: "Export", onSelect: () => exportUsers([u]) },
  ];

  return (
    <div className="min-h-[calc(100vh-116px)] bg-white px-4 pb-[35px] pt-[33px] font-['Roboto',sans-serif] sm:px-8">
      {/* Header */}
      <section className="flex flex-col gap-4 lg:h-[46px] lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-[9px]">
            <h1 className={`text-2xl font-bold leading-[30px] tracking-tight ${NAVY}`}>User Management</h1>
            <span className="rounded-full bg-[#FFD1D9] px-2 text-[11px] font-medium leading-[18px] text-[#7A1230]">Production Read</span>
          </div>
          <p className={`mt-[5px] text-sm leading-5 ${GREY}`}>View and manage attendee accounts across the Tixoza platform.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:pt-1">
          <span className="flex min-h-[26px] flex-wrap items-center gap-x-2 rounded-lg bg-[#FFF1F2] px-3 py-1 text-[11px] text-[#6B3A48] lg:mt-[6px]">
            <span className="size-2 rounded-full bg-[#6B0F2A]" />
            <span className="ml-1">Live Data</span>
            <span aria-hidden>•</span>
            <b className={`font-semibold ${NAVY}`}>Total: {loaded ? fmt(users.length) : "—"} Records</b>
          </span>
          <button
            type="button"
            onClick={() => exportUsers(exportList)}
            className="flex h-[41px] items-center gap-2 rounded-lg bg-white px-[15px] text-base font-semibold text-[#6B0F2A] shadow-[0_1px_6px_rgba(66,24,36,0.08)] hover:bg-[#FFF1F2] cursor-pointer"
          >
            <Download className="size-4" /> Export CSV
          </button>
        </div>
      </section>

      {/* KPIs */}
      <section className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4" aria-label="User metrics">
        <Kpi label="Total Users" value={loaded ? totalUsers : null} icon={Users} iconCls="bg-[#FFD9DC] text-[#D1495B]">
          <Users className="size-3.5 text-brand-accent" />
          All registered accounts
        </Kpi>
        <Kpi label="Active Users" value={loaded ? active : null} icon={CircleCheck} iconCls="bg-emerald-50 text-emerald-700" stripCls="translate-y-0.5">
          <span className="ml-0.5 size-2 rounded-full bg-emerald-600" />
          <b className="font-semibold text-emerald-700">{percentOf(active, totalUsers)}</b> of accounts
        </Kpi>
        <Kpi label="Suspended Users" value={loaded ? suspended : null} icon={ShieldAlert} iconCls="bg-[#FFE3E5] text-[#BA1A1A]">
          <ShieldCheck className="size-3.5 text-[#BA1A1A]" />
          <b className="font-semibold text-[#BA1A1A]">{percentOf(suspended, totalUsers)}</b> of accounts
        </Kpi>
        <Kpi label="New This Month" value={loaded ? newThisMonth(users) : null} icon={UserPlus} iconCls="bg-[#FFD9DC] text-[#D1495B]">
          <CalendarDays className="size-3.5 text-brand-accent" />
          Joined this calendar month
        </Kpi>
      </section>

      {/* Filters */}
      <section className="mb-3 mt-10 flex flex-col gap-3 xl:mb-0 xl:ml-3.5 xl:h-[116px] xl:flex-row xl:items-start xl:justify-between xl:gap-0" aria-label="Filter users">
        <div>
          <div className="flex flex-wrap items-center gap-2 xl:flex-nowrap xl:gap-0">
            <label className={`flex w-full items-center gap-[11px] px-3 xl:w-[433px] ${FILTER}`}>
              <Search className="size-4 shrink-0 text-[#6C6C6C]" />
              <span className="sr-only">Search users</span>
              <input
                value={filters.search}
                onChange={(e) => set("search", e.target.value)}
                placeholder="Search by name, email, or user ID (e.g. USR-9042)..."
                className="min-w-0 flex-1 bg-transparent text-sm text-[#131B2E] outline-none placeholder:text-[#6C6C6C]"
              />
            </label>
            <FilterSelect
              label="Status"
              value={filters.status}
              onChange={(v) => set("status", v)}
              className="min-w-[140px] flex-1 xl:ml-0.5 xl:w-[147px] xl:flex-none"
              options={[
                { value: "all", label: "Status: All" },
                { value: "active", label: "Status: Active" },
                { value: "suspended", label: "Status: Suspended" },
              ]}
            />
            <FilterSelect
              label="Registered"
              value={filters.year}
              onChange={(v) => set("year", v)}
              icon={CalendarDays}
              className="min-w-[170px] flex-1 xl:ml-3 xl:w-[184px] xl:flex-none"
              options={[{ value: "all", label: "Registered: All Time" }, ...joinYears(users).map((y) => ({ value: String(y), label: `Registered: ${y}` }))]}
            />
            <FilterSelect
              label="Sort"
              value={filters.sort}
              onChange={(v) => set("sort", v)}
              className="min-w-[170px] flex-1 xl:ml-[30px] xl:w-[187px] xl:flex-none"
              options={[
                { value: "recent", label: "Sort: Recent First" },
                { value: "oldest", label: "Sort: Oldest First" },
                { value: "name", label: "Sort: Name A–Z" },
              ]}
            />
          </div>
          <button type="button" onClick={reset} className="mt-[17px] flex items-center gap-1 pl-[11px] text-[13px] font-semibold leading-4 text-brand-accent hover:underline cursor-pointer">
            <RotateCcw className="size-3.5" /> Reset
          </button>
        </div>
        <p className={`text-[11px] leading-4 xl:mr-[22px] xl:mt-[30px] ${GREY}`} aria-live="polite">
          Showing <b className={`font-semibold ${NAVY}`}>{total ? `${fmt(firstRow + 1)}–${fmt(firstRow + visible.length)}` : "0"}</b> of <b className={`font-semibold ${NAVY}`}>{fmt(total)}</b> users
        </p>
      </section>

      {/* Table */}
      <section aria-label="Users" className="xl:mt-0">
        <DataState query={query} empty={!users.length} emptyLabel="No users yet">
        <div className="hidden h-[43px] grid-cols-[48px_352fr_133fr_187fr_174fr_290fr] items-center rounded-t-xl bg-[#FFF1F2] px-4 pb-[3px] text-xs font-semibold uppercase tracking-[0.06em] text-zinc-700 lg:grid">
          <input type="checkbox" aria-label="Select all users" checked={allSelected} onChange={toggleAll} className="size-4 accent-brand-accent" />
          <span>User Details</span>
          <span>User ID</span>
          <span>Registration Date</span>
          <span>Booking History</span>
          <span className="flex justify-between">
            Status <span>Actions</span>
          </span>
        </div>
        <ul className="overflow-hidden rounded-t-xl lg:rounded-none">
          {visible.map((u, i) => (
            <li
              key={u.id}
              className={`grid grid-cols-[28px_1fr_auto] items-center gap-x-2 gap-y-2 border-b border-zinc-100 px-4 py-3 lg:h-[66.33px] lg:grid-cols-[48px_352fr_133fr_187fr_174fr_290fr] lg:gap-0 lg:border-b-0 lg:py-0 ${
                u.status === "suspended" ? "bg-[#FFF9F9] lg:h-[70px]" : i % 2 ? "bg-[#FCFDFF]" : "bg-white"
              }`}
            >
              <input type="checkbox" aria-label={`Select ${u.name}`} checked={selected.has(u.id)} onChange={() => toggle(u.id)} className="size-4 accent-brand-accent" />
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-full text-base font-bold ${AVATAR[toneIndex(u.id, AVATAR.length)]}`}>{u.initials}</span>
                <div className="min-w-0">
                  <Link href={userHref(u)} className={`block truncate text-base font-semibold leading-5 hover:text-brand-accent ${NAVY}`}>
                    {u.name}
                  </Link>
                  <div className={`truncate text-[13px] leading-[18px] ${GREY}`}>{u.email}</div>
                </div>
              </div>
              <RowMenu label={`Actions for ${u.name}`} items={menuItems(u)} className="col-start-3 row-start-1 size-6 lg:hidden" />
              <div className="col-span-3 grid grid-cols-2 items-start gap-x-4 gap-y-2 pl-9 lg:contents">
                <span className="col-span-2 w-fit rounded bg-[#E4E8FF] lg:col-span-1 px-2.5 text-xs font-medium leading-[22px] tracking-[0.02em] text-brand-accent">{userId(u)}</span>
                <div>
                  <div className={`text-[13px] font-medium leading-[18px] ${NAVY}`}>{u.registeredDate}</div>
                  <div className={`text-[11px] leading-4 ${GREY}`}>{u.registeredTime}</div>
                </div>
                <div>
                  <div className={`text-[13px] font-medium leading-[18px] ${NAVY}`}>{u.bookings === null ? "—" : `${fmt(u.bookings)} ${u.bookings === 1 ? "booking" : "bookings"}`}</div>
                  {u.gmv && <div className={`text-[11px] leading-4 ${GREY}`}>{u.gmv} spent</div>}
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 lg:col-span-1">
                  <StatusBadge user={u} />
                  <span className="flex items-center gap-1 lg:-mr-0.5">
                    {u.status === "suspended" && (
                      <button
                        type="button"
                        onClick={() => setModal({ type: "reactivate", user: u })}
                        className="h-[22px] rounded bg-[#D8E2FF] px-2 text-[11px] font-semibold text-[#04594A] hover:bg-[#C9D6FF] cursor-pointer"
                      >
                        Reactivate
                      </button>
                    )}
                    <RowMenu label={`Actions for ${u.name}`} items={menuItems(u)} className="hidden size-5 lg:grid" />
                  </span>
                </div>
              </div>
            </li>
          ))}
          {!visible.length && (
            <li className="px-4 py-14 text-center">
              <p className={`text-sm font-medium ${NAVY}`}>No users match these filters</p>
              <button type="button" onClick={reset} className="mt-2 text-[13px] font-semibold text-brand-accent hover:underline cursor-pointer">
                Reset filters
              </button>
            </li>
          )}
        </ul>

        <div className="flex flex-col gap-3 rounded-b-xl bg-[#FFF1F2] px-4 py-3 lg:h-14 lg:flex-row lg:items-center lg:justify-between lg:py-0">
          <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] ${GREY}`}>
            <span>
              Showing <b className={`font-semibold ${NAVY}`}>{total ? fmt(firstRow + 1) : 0}</b> to <b className={`font-semibold ${NAVY}`}>{fmt(firstRow + visible.length)}</b> of{" "}
              <b className={`font-semibold ${NAVY}`}>{fmt(total)}</b> entries
            </span>
            <label className="flex items-center gap-1.5 text-[11px] font-medium">
              Rows:
              <span className="relative flex h-6 w-28 items-center rounded-md bg-white">
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setPage(1);
                  }}
                  className={`size-full appearance-none rounded-md bg-transparent pl-3 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand-accent cursor-pointer ${NAVY}`}
                >
                  <option value={10}>10 per page</option>
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </span>
            </label>
          </div>
          <nav aria-label="Pagination" className="flex flex-wrap items-center gap-[5px]">
            <PageButton disabled={current === 1} onClick={() => setPage(current - 1)}>
              Previous
            </PageButton>
            {pageWindow(current, pages).map((n, i) =>
              n === "gap" ? (
                <span key={`gap-${i}`} className={`px-[5px] text-xs ${GREY}`} aria-hidden>
                  ...
                </span>
              ) : (
                <PageButton key={n} active={n === current} onClick={() => setPage(n)}>
                  {fmt(n)}
                </PageButton>
              ),
            )}
            <PageButton disabled={current === pages} onClick={() => setPage(current + 1)}>
              Next
            </PageButton>
          </nav>
        </div>
        </DataState>
      </section>

      {/* Compliance note */}
      <section className="mt-[29px] flex flex-col gap-3 rounded-xl bg-[#FFF1F2] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#F6DDE0]">
            <ShieldCheck className="size-4 text-brand-accent" />
          </span>
          <p className={`max-w-[925px] text-[13px] leading-[18px] ${GREY}`}>
            <b className="font-semibold text-black">User Privacy &amp; PII Compliance:</b> All attendee account access, suspension triggers, and identity lookups are
            cryptographically logged under ISO/IEC 27001 audit policies. Authorized super-admin access only.
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 pl-11 text-[11px] font-semibold text-brand-accent sm:pl-0">
          <Lock className="size-3.5" /> Audit Trail Active
        </span>
      </section>

      {modal?.type === "suspend" && <SuspendUserModal user={modal.user} onClose={() => setModal(null)} />}
      {modal?.type === "reactivate" && <ReactivateModal user={modal.user} onClose={() => setModal(null)} />}
      {modal?.type === "reset" && <PasswordResetModal user={modal.user} onClose={() => setModal(null)} />}
    </div>
  );
}

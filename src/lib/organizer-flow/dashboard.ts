"use client";

// Data for the organizer dashboard (Overview, Events, Orders, Payouts) and its two modals. Hooks read the typed API in
// src/lib/api/organizers.ts; the pure helpers below turn those bodies into what the screens render, never inventing a
// number: a value the API doesn't give stays null and the UI shows "—".
import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createWithdrawal,
  getMonthlyTicketSales,
  getMyEvent,
  getMyOrganizer,
  getOrganizerBalance,
  getOrganizerKpis,
  getOrganizerOrder,
  listAllOrganizerOrders,
  listMyEvents,
  listOrganizerDocs,
  listWithdrawals,
  type OrganizerEvent,
  type OrganizerProfile,
  type Withdrawal,
  type WithdrawalRefusal,
} from "@/lib/api/organizers";
import { ApiError } from "@/lib/api/client";
import { dig, monthlySeries, organizerBalance, organizerKpis, pickNumber, pickText } from "@/lib/portal/moneyAdapters";
import { toEventRow, type EventRow } from "@/lib/portal/eventsAdapters";
import { toPayout, type PayoutView } from "@/lib/portal/peopleAdapters";
import { ORG_KEYS } from "./keys";

/** KYC needs this many verification documents (PAN and Aadhaar). */
export const REQUIRED_DOCS = 2;
/** The design's minimum payout, used until the balance (`min_payout`) loads. */
export const MIN_PAYOUT = 500;

/** The platform's minimum payout from the balance body, or the design's default. */
export const minPayoutOf = (balance: unknown) => pickNumber(balance, "min_payout") ?? MIN_PAYOUT;

/** "HDFC ••••7890", or "UPI" / "Bank account" when the row has no destination. */
export function withdrawalMethodLabel(w: Pick<Withdrawal, "method" | "destination">) {
  if (w.destination) return w.destination;
  if (!w.method) return null;
  return /upi|vpa/i.test(w.method) ? "UPI" : "Bank account";
}

/* ------------------------------------------------------------------ */
/* Queries                                                              */
/* ------------------------------------------------------------------ */

export const useOrganizerProfile = () => useQuery({ queryKey: ORG_KEYS.profile, queryFn: getMyOrganizer });
export const useOrganizerKpis = () => useQuery({ queryKey: ORG_KEYS.kpis, queryFn: getOrganizerKpis });
export const useMyEvents = () => useQuery({ queryKey: ORG_KEYS.events, queryFn: listMyEvents });
export const useMonthlySales = () => useQuery({ queryKey: ORG_KEYS.monthlySales, queryFn: getMonthlyTicketSales });
export const useOrganizerBalance = () => useQuery({ queryKey: ORG_KEYS.balance, queryFn: getOrganizerBalance });
export const useWithdrawals = () => useQuery({ queryKey: ORG_KEYS.withdrawals, queryFn: listWithdrawals });

/** Docs are only fetched when the profile body doesn't carry `verification_docs`. */
export const useOrganizerDocs = (enabled: boolean) => useQuery({ queryKey: ORG_KEYS.docs, queryFn: listOrganizerDocs, enabled });

/** Every order of every event; the server does search and status, the event filter is applied on the rows. */
export const useAllOrders = (params: { search: string; status: string }) =>
  useQuery({
    queryKey: [...ORG_KEYS.orders, "all", params],
    queryFn: () => listAllOrganizerOrders({ search: params.search || undefined, status: params.status || undefined }),
    placeholderData: keepPreviousData,
  });

export const useOrderDetail = (code: string) => useQuery({ queryKey: ORG_KEYS.order(code), queryFn: () => getOrganizerOrder(code), enabled: !!code });

/** The event list has no sales count; the detail does. Fetched only for the few upcoming cards. */
export function useEventsSold(ids: string[]) {
  return useQueries({
    queries: ids.map((id) => ({ queryKey: [...ORG_KEYS.event(id), "dashboard-card"], queryFn: () => getMyEvent(id), staleTime: 60_000 })),
    combine: (results) => Object.fromEntries(ids.map((id, i) => [id, pickNumber(results[i]?.data, "total_tickets_sold")])) as Record<string, number | null>,
  });
}

/* ------------------------------------------------------------------ */
/* Withdrawals                                                          */
/* ------------------------------------------------------------------ */

/** The 400 body when a request is below the minimum or above the balance. */
export function refusalOf(err: unknown): WithdrawalRefusal | null {
  if (!(err instanceof ApiError) || err.status !== 400 || !err.body || typeof err.body !== "object") return null;
  const body = err.body as Partial<WithdrawalRefusal>;
  return typeof body.detail === "string" ? (body as WithdrawalRefusal) : null;
}

export function useCreateWithdrawal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (amount: number) => createWithdrawal({ amount }),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ORG_KEYS.withdrawals });
      void qc.invalidateQueries({ queryKey: ORG_KEYS.balance });
    },
  });
}

/** "PAY-1042" for numeric ids, "PAY-3F2A9C1B" for uuids. */
export const payoutRequestId = (id: string) => `PAY-${/^\d+$/.test(id) ? id : id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

export const WITHDRAWAL_FILTERS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "processing", label: "Processing" },
  { value: "settled", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "rejected", label: "Rejected" },
];

export const sortWithdrawals = (rows: Withdrawal[] | undefined) =>
  [...(rows ?? [])].sort((a, b) => Date.parse(b.requested_at || "") - Date.parse(a.requested_at || "") || 0);

/* ------------------------------------------------------------------ */
/* KYC and payout readiness                                             */
/* ------------------------------------------------------------------ */

export interface PayoutMethod extends PayoutView {
  /** "HDFC Bank ••••••4521" */
  label: string;
  kind: "bank" | "upi";
}

export function payoutMethodOf(profile: OrganizerProfile | undefined): PayoutMethod | null {
  const view = toPayout(profile?.payout_account);
  if (!view) return null;
  const type = pickText(profile?.payout_account, "account_type").toLowerCase();
  const kind = /upi|vpa/.test(type) ? "upi" : "bank";
  const upiId = pickText(profile?.payout_account, "vpa", "upi_id");
  const label = kind === "upi" ? `UPI ${upiId || view.account}`.trim() : [view.bank || "Bank account", view.account].filter(Boolean).join(" ");
  if (!view.account && !view.bank && !upiId) return null;
  return { ...view, kind, label };
}

export interface KycState {
  docs: number | null;
  hasPayoutAccount: boolean;
  payoutStatus: OrganizerProfile["payout_status"] | undefined;
  verified: boolean | undefined;
  complete: boolean;
  /** "KYC: 1 of 2 documents uploaded · Payout details missing" (balance is appended by the banner). */
  problems: string[];
}

export function kycStateOf(profile: OrganizerProfile | undefined, docCount: number | null): KycState {
  const method = payoutMethodOf(profile);
  const payoutStatus = profile?.payout_status;
  const verified = profile?.is_verified;
  const problems: string[] = [];
  if (docCount === null || docCount < REQUIRED_DOCS) problems.push(`KYC: ${docCount ?? 0} of ${REQUIRED_DOCS} documents uploaded`);
  else if (verified === false) problems.push("KYC documents under review");
  if (!method) problems.push("Payout details missing");
  else if (payoutStatus === "failed") problems.push("Payout verification failed");
  else if (payoutStatus !== "verified") problems.push("Payout details pending verification");
  return { docs: docCount, hasPayoutAccount: !!method, payoutStatus, verified, complete: problems.length === 0, problems };
}

/* ------------------------------------------------------------------ */
/* Stats and metrics                                                    */
/* ------------------------------------------------------------------ */

const isEnded = (e: { end_at?: string; start_at?: string }, now: number) => {
  const end = Date.parse(e.end_at || e.start_at || "");
  return Number.isFinite(end) && end < now;
};

/** Published events that have ended are shown as "Completed", like the design. */
export const displayStatus = (e: OrganizerEvent, now = Date.now()) => (e.status === "published" && isEnded(e, now) ? "completed" : e.status);

export interface DashboardStats {
  revenue: number | null;
  activeEvents: number | null;
  ticketsSold: number | null;
  totalEvents: number | null;
}

export function dashboardStats(kpis: unknown, events: OrganizerEvent[] | undefined, now = Date.now()): DashboardStats {
  const k = organizerKpis(kpis);
  return {
    revenue: k.revenue,
    activeEvents: events ? events.filter((e) => e.status === "published" && !isEnded(e, now)).length : null,
    ticketsSold: k.tickets,
    totalEvents: events ? events.length : k.events,
  };
}

export interface PerformanceMetrics {
  /** `avg_event_revenue`; failing that, revenue ÷ events that went on sale (published, live or ended). */
  avgRevenue: number | null;
  /** `avg_attendance_rate` in %; failing that, tickets sold ÷ total capacity of those events. */
  attendanceRate: number | null;
  /** `avg_event_rating` across the organizer's reviewed events. */
  avgRating: number | null;
}

export function performanceMetrics(kpis: unknown, events: OrganizerEvent[] | undefined): PerformanceMetrics {
  const k = organizerKpis(kpis);
  const onSale = (events ?? []).filter((e) => e.status === "published");
  const capacity = onSale.reduce((sum, e) => sum + (typeof e.capacity === "number" && e.capacity > 0 ? e.capacity : 0), 0);
  return {
    avgRevenue: pickNumber(kpis, "avg_event_revenue") ?? (k.revenue !== null && onSale.length ? k.revenue / onSale.length : null),
    attendanceRate: pickNumber(kpis, "avg_attendance_rate") ?? (k.tickets !== null && capacity ? (k.tickets / capacity) * 100 : null),
    avgRating: pickNumber(kpis, "avg_event_rating", "average_rating"),
  };
}

/* ------------------------------------------------------------------ */
/* Monthly chart                                                        */
/* ------------------------------------------------------------------ */

export const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface MonthPoint {
  month: string;
  tickets: number;
}

/** Years present in the data, newest first, always including the current one. */
export function chartYears(data: unknown, now = new Date()) {
  const years = new Set<number>([now.getFullYear()]);
  for (const p of monthlySeries(data)) if (/^\d{4}-\d{2}$/.test(p.date)) years.add(Number(p.date.slice(0, 4)));
  return [...years].sort((a, b) => b - a);
}

/** Jan–Dec of one year; months the API didn't return are 0. Rows without a readable month are left out. */
export function yearSeries(data: unknown, year: number): MonthPoint[] {
  const totals = new Array<number>(12).fill(0);
  for (const p of monthlySeries(data)) {
    if (!/^\d{4}-\d{2}$/.test(p.date) || Number(p.date.slice(0, 4)) !== year) continue;
    totals[Number(p.date.slice(5, 7)) - 1]! += p.bookings;
  }
  return MONTH_LABELS.map((month, i) => ({ month, tickets: totals[i]! }));
}

/* ------------------------------------------------------------------ */
/* Events                                                               */
/* ------------------------------------------------------------------ */

/** Tags arrive as a list, a JSON string of one, or comma text. */
export function tagsOf(e: unknown): string[] {
  const raw = dig(e, "tags");
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      list = raw.split(",");
    }
  }
  if (!Array.isArray(list)) return [];
  return list.map((t) => (typeof t === "string" ? t : pickText(t, "name", "label"))).map((t) => t.trim()).filter(Boolean);
}

export interface DashboardEvent extends EventRow {
  displayStatus: string;
  tags: string[];
}

export const toDashboardEvent = (e: OrganizerEvent, now = Date.now()): DashboardEvent => ({ ...toEventRow(e), displayStatus: displayStatus(e, now), tags: tagsOf(e) });

/** The next 3 published or pending events by start date. */
export function upcomingEvents(events: OrganizerEvent[] | undefined, now = Date.now(), limit = 3) {
  return (events ?? [])
    .filter((e) => (e.status === "published" || e.status === "pending_approval") && !isEnded(e, now))
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at))
    .slice(0, limit)
    .map((e) => toDashboardEvent(e, now));
}

export const EVENT_FILTERS = [
  { value: "draft", label: "Draft" },
  { value: "pending_approval", label: "Pending Approval" },
  { value: "published", label: "Published" },
  { value: "completed", label: "Completed" },
  { value: "unpublished", label: "Unpublished" },
  { value: "cancelled", label: "Cancelled" },
];

export const ORDER_FILTERS = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "reserved", label: "Reserved" },
  { value: "refund_pending", label: "Refund Pending" },
  { value: "refunded", label: "Refunded" },
  { value: "refund_failed", label: "Refund Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

export { organizerBalance };

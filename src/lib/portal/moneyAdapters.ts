// Maps order, ledger, withdrawal and analytics responses onto what the dashboard, bookings and finance screens render.
// List rows follow the backend's /api/schema/. Ledger, balance, settlement, analytics and admin order detail bodies
// aren't described there, so those are read defensively; every guessed key is listed in gaps-money.md.
import type { AdminOrder, AdminPendingRefund, AdminPlatformRule, AdminTicket, AdminWithdrawal, OrderStatus, WithdrawalStatus } from "@/lib/api/admin";
import type { OrganizerOrder, PaymentBreakdown, Withdrawal } from "@/lib/api/organizers";

export const DASH = "—";

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);

/** First present value among dotted paths ("event.title"). */
export function dig(row: unknown, ...paths: string[]): unknown {
  for (const path of paths) {
    let value: unknown = row;
    for (const key of path.split(".")) value = isRow(value) ? value[key] : undefined;
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

export function pickText(row: unknown, ...paths: string[]) {
  const value = dig(row, ...paths);
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

/** Numbers and decimal strings ("1200.50", "₹1,200"); anything else is null, so it renders as "—" and never as 0. */
export function parseMoney(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const text = value.replace(/[₹,\s]/g, "");
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : null;
}

export const pickNumber = (row: unknown, ...paths: string[]) => {
  for (const path of paths) {
    const parsed = parseMoney(dig(row, path));
    if (parsed !== null) return parsed;
  }
  return null;
};

/** formatPrice in data/events reads 0 as "Free" and drops paise, neither of which suits an account balance. */
export function inr(value: number | null | undefined) {
  if (value === null || value === undefined) return DASH;
  const text = Math.abs(value).toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(value) ? 0 : 2 });
  return `${value < 0 ? "-" : ""}₹${text}`;
}

export const inrOf = (value: unknown) => inr(parseMoney(value));
export const count = (value: number | null | undefined) => (value === null || value === undefined ? DASH : value.toLocaleString("en-US"));
export const plural = (value: number, noun: string, many = `${noun}s`) => `${count(value)} ${value === 1 ? noun : many}`;

const asDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function dateTime(iso: string | null | undefined) {
  const date = iso ? asDate(iso) : null;
  return date ? date.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : DASH;
}

/** yyyy-mm-dd in IST, the calendar the portal shows, so a late-evening order lands on the day it appears under. */
export function dayKey(iso: string) {
  const date = asDate(iso);
  return date ? date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "";
}

const humanize = (key: string) => {
  const text = key.replace(/[_-]+/g, " ").trim().toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Ticket uuids are what the gate accepts, so lists only show the start of one. */
export const shortId = (id: string) => (id.length > 12 ? `${id.slice(0, 8)}…` : id);

/* ------------------------------------------------------------------ */
/* Orders                                                               */
/* ------------------------------------------------------------------ */

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";
export type OrderGroup = "confirmed" | "pending" | "cancelled" | "refund";

export const ORDER_STATUS: Record<OrderStatus, { label: string; group: OrderGroup; tone: Tone }> = {
  paid: { label: "Paid", group: "confirmed", tone: "success" },
  pending: { label: "Pending Payment", group: "pending", tone: "warning" },
  reserved: { label: "Reserved", group: "pending", tone: "warning" },
  cancelled: { label: "Cancelled", group: "cancelled", tone: "danger" },
  expired: { label: "Expired", group: "cancelled", tone: "neutral" },
  refund_pending: { label: "Refund Pending", group: "refund", tone: "info" },
  refund_failed: { label: "Refund Failed", group: "refund", tone: "danger" },
  refunded: { label: "Refunded", group: "refund", tone: "info" },
};

export const orderStatus = (status: string | undefined) => ORDER_STATUS[status as OrderStatus] ?? { label: status ? humanize(status) : DASH, group: null, tone: "neutral" as Tone };

export interface OrderRow {
  code: string;
  event: string;
  /** Event id for admins; organizer rows only carry the title. */
  eventKey: string;
  buyer: string;
  email: string;
  organizer: string;
  createdAt: string;
  day: string;
  date: string;
  amount: string;
  quantity: number | null;
  status: string;
}

export function toOrderRow(o: AdminOrder | OrganizerOrder | Row): OrderRow {
  return {
    code: pickText(o, "order_code"),
    event: pickText(o, "event_title") || DASH,
    eventKey: pickText(o, "event", "event_title"),
    buyer: pickText(o, "buyer_name"),
    email: pickText(o, "buyer_email"),
    organizer: pickText(o, "organizer_name") || DASH,
    createdAt: pickText(o, "created_at"),
    day: dayKey(pickText(o, "created_at")),
    date: dateTime(pickText(o, "created_at")),
    amount: inrOf(dig(o, "total_amount")),
    quantity: pickNumber(o, "quantity"),
    status: pickText(o, "status"),
  };
}

export interface OrderTicket {
  id: string;
  name: string;
  uuid: string;
  status: string;
  price: string;
  checkedIn: boolean;
  checkedInAt: string;
}

export interface OrderView extends OrderRow {
  phone: string;
  paymentId: string;
  eventDate: string;
  venue: string;
  tickets: OrderTicket[];
  checkedIn: number;
  ticketCount: number | null;
  breakdown: { label: string; value: string; strong?: boolean }[];
  fee: string;
  gatewayFee: string;
  net: string;
  timeline: { label: string; time: string; tone: "neutral" | "success" | "warning" | "danger" }[];
}

const BREAKDOWN: [keyof PaymentBreakdown, string][] = [
  ["gross_amount", "Gross amount"],
  ["convenience_fee", "Convenience fee"],
  ["promo_discount", "Promo discount"],
  ["platform_fee", "Platform fee"],
  ["gateway_fee", "Gateway fee"],
  ["tax_amount", "Tax"],
  ["total_paid_by_buyer", "Total paid by buyer"],
  ["net_to_organizer", "Net to organizer"],
];

export function toOrderView(data: Row): OrderView {
  const row = toOrderRow(data);
  const pay = dig(data, "payment_breakdown");
  const list = dig(data, "tickets");
  const tickets = (Array.isArray(list) ? list : []).map(
    (t): OrderTicket => ({
      id: pickText(t, "id", "uuid"),
      name: pickText(t, "ticket_name", "ticket_type_name", "ticket_type") || DASH,
      uuid: pickText(t, "uuid"),
      status: pickText(t, "status"),
      price: inrOf(dig(t, "price")),
      checkedIn: dig(t, "checked_in") === true,
      checkedInAt: pickText(t, "checked_in_at"),
    }),
  );
  const timeline: OrderView["timeline"] = [{ label: "Booking created", time: row.date, tone: "neutral" }];
  const stamp = (key: string, label: string, tone: OrderView["timeline"][number]["tone"]) => {
    const at = pickText(data, key);
    if (at) timeline.push({ label, time: dateTime(at), tone });
  };
  stamp("refund_initiated_at", "Refund initiated", "warning");
  stamp("refund_completed_at", "Refund completed", "success");
  for (const t of tickets) if (t.checkedInAt) timeline.push({ label: `${t.name} checked in`, time: dateTime(t.checkedInAt), tone: "success" });

  return {
    ...row,
    event: pickText(data, "event_title", "event.title", "event_details.title") || row.event,
    organizer: pickText(data, "organizer_name", "event.organizer.organization_name", "event_details.organizer_name") || row.organizer,
    phone: pickText(data, "buyer_phone", "user.phone"),
    paymentId: pickText(data, "payment_id"),
    eventDate: dateTime(pickText(data, "event.start_at", "start_at", "event_details.start_at")),
    venue: pickText(data, "event.venue.venue", "event_details.venue"),
    tickets,
    checkedIn: tickets.filter((t) => t.checkedIn).length,
    ticketCount: tickets.length || row.quantity,
    breakdown: BREAKDOWN.flatMap(([key, label]) => (dig(pay, key) === undefined ? [] : [{ label, value: inrOf(dig(pay, key)), strong: key === "net_to_organizer" }])),
    fee: inrOf(dig(pay, "platform_fee")),
    gatewayFee: inrOf(dig(pay, "gateway_fee")),
    net: inrOf(dig(pay, "net_to_organizer")),
    timeline,
  };
}

export interface TicketRow {
  uuid: string;
  name: string;
  buyer: string;
  status: string;
  checkedIn: string;
  scannedBy: string;
}

export const toTicketRow = (t: AdminTicket): TicketRow => ({
  uuid: pickText(t, "uuid"),
  name: pickText(t, "ticket_type_name") || DASH,
  buyer: pickText(t, "buyer_email") || DASH,
  status: pickText(t, "status"),
  checkedIn: t.checked_in ? dateTime(t.checked_in_at) : "Not checked in",
  scannedBy: pickText(t, "scanned_by_name") || DASH,
});

/* ------------------------------------------------------------------ */
/* Dashboard series                                                     */
/* ------------------------------------------------------------------ */

export function countBy<T>(rows: T[] | undefined, keyOf: (row: T) => unknown) {
  const out: Record<string, number> = {};
  for (const row of rows ?? []) {
    const key = String(keyOf(row) ?? "");
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

export interface ChartPoint {
  date: string;
  /** Set when the API's month isn't a date we can read. */
  label?: string;
  bookings: number;
}

export type BookingRange = "7D" | "30D" | "90D" | "1Y";
const RANGE_DAYS: Record<BookingRange, number> = { "7D": 7, "30D": 30, "90D": 90, "1Y": 365 };

/** Bookings per day from the admin order list (per month for 1Y). Days without orders stay on the axis as 0. */
export function bookingSeries(days: string[], range: BookingRange, now = new Date()): ChartPoint[] {
  const perKey = countBy(days.filter(Boolean), (d) => (range === "1Y" ? d.slice(0, 7) : d));
  const points: ChartPoint[] = [];
  if (range === "1Y") {
    for (let i = 11; i >= 0; i--) {
      const key = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7);
      points.push({ date: key, bookings: perKey[key] ?? 0 });
    }
    return points;
  }
  for (let i = RANGE_DAYS[range] - 1; i >= 0; i--) {
    const key = dayKey(new Date(now.getTime() - i * 86_400_000).toISOString());
    points.push({ date: key, bookings: perKey[key] ?? 0 });
  }
  return points;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function monthKey(value: unknown, year?: unknown) {
  const text = String(value ?? "").trim();
  if (/^\d{4}-\d{2}/.test(text)) return text.slice(0, 7);
  const index = MONTHS.indexOf(text.slice(0, 3).toLowerCase());
  const number = index >= 0 ? index + 1 : /^\d{1,2}$/.test(text) ? Number(text) : 0;
  if (number < 1 || number > 12) return null;
  const y = /\d{4}/.exec(text)?.[0] ?? (year ? String(year) : "");
  return y ? `${y}-${String(number).padStart(2, "0")}` : null;
}

/** Body undocumented: a list of month rows, the same under a key, or a `{month: count}` map. */
export function monthlySeries(data: unknown): ChartPoint[] {
  const nested = isRow(data) ? Object.values(data).find(Array.isArray) : undefined;
  const list = Array.isArray(data) ? data : nested;
  if (list) {
    return list.flatMap((row): ChartPoint[] => {
      const bookings = pickNumber(row, "tickets_sold", "tickets", "total_tickets", "total", "count", "sold", "quantity");
      const month = dig(row, "month", "label", "period", "date");
      if (bookings === null || month === undefined) return [];
      const key = monthKey(month, dig(row, "year"));
      return [key ? { date: key, bookings } : { date: String(month), label: String(month), bookings }];
    });
  }
  if (!isRow(data)) return [];
  return Object.entries(data).flatMap(([month, value]): ChartPoint[] => {
    const bookings = parseMoney(value);
    if (bookings === null) return [];
    const key = monthKey(month);
    return [key ? { date: key, bookings } : { date: month, label: month, bookings }];
  });
}

/* ------------------------------------------------------------------ */
/* Ledger                                                               */
/* ------------------------------------------------------------------ */

export interface LedgerRow {
  id: string;
  type: string;
  typeLabel: string;
  amount: number | null;
  amountText: string;
  event: string;
  orderCode: string;
  account: string;
  createdAt: string;
  date: string;
  note: string;
}

const signedAmount = (e: unknown) => {
  const credit = pickNumber(e, "credit", "credit_amount");
  const debit = pickNumber(e, "debit", "debit_amount");
  if (credit || debit) return (credit ?? 0) - (debit ?? 0);
  const amount = pickNumber(e, "amount", "signed_amount", "value");
  if (amount === null) return null;
  return /debit|^dr$/i.test(pickText(e, "direction", "entry_type", "side")) ? -Math.abs(amount) : amount;
};

export function toLedgerRow(e: unknown, index: number): LedgerRow {
  const amount = signedAmount(e);
  const type = pickText(e, "tx_type", "transaction_type", "type");
  const reference = pickText(e, "reference", "reference_id");
  const createdAt = pickText(e, "created_at", "timestamp", "date");
  return {
    id: pickText(e, "id", "uuid", "entry_id", "transaction_id") || `${type}-${index}`,
    type,
    typeLabel: type ? humanize(type) : DASH,
    amount,
    amountText: inr(amount),
    event: pickText(e, "event_title", "event.title", "event_name") || DASH,
    orderCode: pickText(e, "order_code", "order.order_code", "metadata.order_code") || (/^TXL-/i.test(reference) ? reference : ""),
    account: pickText(e, "organizer_name", "organizer.organization_name", "account_name", "account.name", "account_type", "account.account_type") || DASH,
    createdAt,
    date: dateTime(createdAt),
    note: pickText(e, "description", "note", "memo"),
  };
}

export const TX_TYPES = ["TICKET_SALE", "REFUND_HOLD", "WITHDRAWAL_HOLD", "WITHDRAWAL_REVERSED", "WITHDRAWAL_SETTLED"];
export const ACCOUNT_TYPES = ["ORGANIZER", "PLATFORM", "ESCROW", "GATEWAY"];
export const txLabel = humanize;

export type RevenueView = "Daily" | "Weekly" | "Cumulative";
export interface RevenuePoint {
  label: string;
  net: number;
}

const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });

/** Ledger movement per day over the window, summed from ledger entries. */
export function revenueSeries(rows: LedgerRow[], view: RevenueView, days = 30, now = new Date()): RevenuePoint[] {
  const totals: Record<string, number> = {};
  for (const row of rows) {
    if (row.amount === null || !row.createdAt) continue;
    const day = dayKey(row.createdAt);
    if (day) totals[day] = (totals[day] ?? 0) + row.amount;
  }
  if (!Object.keys(totals).length) return [];
  const daily = Array.from({ length: days }, (_, i) => {
    const day = dayKey(new Date(now.getTime() - (days - 1 - i) * 86_400_000).toISOString());
    return { label: dayLabel(day), net: totals[day] ?? 0 };
  });
  return byView(daily, view);
}

/** The revenue-series API's days (`{date, gross, net}`), as net per day, week or running total. Empty when nothing moved. */
export function revenueFromSeries(series: { date: string; net: unknown }[] | undefined, view: RevenueView): RevenuePoint[] {
  const daily = (series ?? []).map((p) => ({ label: dayLabel(p.date), net: parseMoney(p.net) ?? 0 }));
  return daily.some((p) => p.net !== 0) ? byView(daily, view) : [];
}

function byView(daily: RevenuePoint[], view: RevenueView): RevenuePoint[] {
  if (view === "Daily") return daily;
  if (view === "Cumulative") {
    let running = 0;
    return daily.map((p) => ({ label: p.label, net: (running += p.net) }));
  }
  const weeks: RevenuePoint[] = [];
  for (let i = 0; i < daily.length; i += 7) {
    weeks.push({ label: `Week of ${daily[i]!.label}`, net: daily.slice(i, i + 7).reduce((sum, p) => sum + p.net, 0) });
  }
  return weeks;
}

export interface BalanceRow {
  id: string;
  account: string;
  type: string;
  balance: string;
}

export const toBalanceRow = (row: unknown, index: number): BalanceRow => ({
  id: pickText(row, "id", "account_id") || String(index),
  account: pickText(row, "organizer_name", "name", "account_name", "owner", "account_type") || DASH,
  type: pickText(row, "account_type", "type") || DASH,
  balance: inr(pickNumber(row, "balance", "current_balance", "amount")),
});

/* ------------------------------------------------------------------ */
/* Summaries with undocumented bodies                                   */
/* ------------------------------------------------------------------ */

export const settlementFigures = (s: unknown) => ({
  platform: pickNumber(s, "platform_total_earnings", "platform_earnings", "total_platform_earnings", "platform_total", "platform.total_earnings", "platform.balance", "platform"),
  organizers: pickNumber(s, "organizer_balances", "total_organizer_balance", "organizer_balances_total", "organizer_total", "pending_payout", "organizers.total", "organizers.balance"),
  escrow: pickNumber(s, "escrow", "escrow_balance", "escrow_total", "refunds_in_flight", "escrow.balance", "escrow.total"),
});

export const organizerBalance = (b: unknown) => {
  const balance = pickNumber(b, "balance", "current_balance", "available_balance");
  const earned = pickNumber(b, "total_earned", "total_credits", "total_credit", "lifetime_earnings", "summary.total_credits");
  return {
    balance,
    // A zero balance has nothing to withdraw. Withdrawn is only implied to be 0 if nothing was earned either: earnings that
    // left a zero balance went somewhere, so that stays unknown rather than a wrong ₹0.
    withdrawable: pickNumber(b, "withdrawable_balance", "withdrawable", "available_for_withdrawal") ?? (balance === 0 ? 0 : null),
    earned,
    withdrawn: pickNumber(b, "total_withdrawn", "total_debits", "total_debit", "summary.total_debits") ?? (balance === 0 && !earned ? 0 : null),
    refunds: pickNumber(b, "total_refunds", "total_refunded", "summary.total_refunds"),
    /** Earnings still in the settlement hold: part of the balance, not yet withdrawable. */
    pending: pickNumber(b, "pending_settlement", "pending_balance"),
    /** When the held earnings are released, ISO. */
    nextPayoutAt: pickText(b, "next_payout_at") || null,
  };
};

export const organizerKpis = (k: unknown) => ({
  revenue: pickNumber(k, "total_revenue", "revenue", "gross_revenue", "net_revenue"),
  tickets: pickNumber(k, "total_tickets_sold", "tickets_sold", "total_tickets"),
  orders: pickNumber(k, "total_orders", "orders", "orders_count"),
  events: pickNumber(k, "total_events", "events", "events_count"),
  upcoming: pickNumber(k, "upcoming_events", "active_events", "live_events"),
});

const MONEY_KEY = /amount|revenue|value|volume|liability|refunded$/i;

/** Every number in a body we have no schema for, one level deep, so nothing the API returns hides behind a wrong guess. */
export function scalarTiles(data: unknown, skip: RegExp = /(^|_)(id|uuid|code|token|secret|password)$/i) {
  const tiles: { label: string; value: string }[] = [];
  const walk = (row: Row, prefix: string) => {
    for (const [key, value] of Object.entries(row)) {
      if (skip.test(key)) continue;
      if (isRow(value) && !prefix) walk(value, `${key} `);
      const number = parseMoney(value);
      if (number !== null) tiles.push({ label: humanize(prefix + key), value: MONEY_KEY.test(prefix + key) ? inr(number) : count(number) });
    }
  };
  if (isRow(data)) walk(data, "");
  return tiles;
}

/* ------------------------------------------------------------------ */
/* Payouts, refunds, platform rules                                     */
/* ------------------------------------------------------------------ */

export const WITHDRAWAL_STATUS: Record<WithdrawalStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "info" },
  processing: { label: "Processing", tone: "info" },
  settled: { label: "Settled", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  rejected: { label: "Rejected", tone: "danger" },
};

export type WithdrawalAction = "approve" | "reject" | "processing" | "settle" | "fail";

/** The backend's transitions, from the docstrings on admins/withdrawals/{id}/*. */
export const WITHDRAWAL_ACTIONS: Record<WithdrawalStatus, WithdrawalAction[]> = {
  pending: ["approve", "reject"],
  approved: ["processing", "reject"],
  processing: ["settle", "fail"],
  settled: [],
  failed: [],
  rejected: [],
};

export interface WithdrawalRow {
  id: string;
  organizer: string;
  email: string;
  amount: string;
  status: WithdrawalStatus | "";
  statusLabel: string;
  tone: Tone;
  requested: string;
  processed: string;
  settled: string;
  reason: string;
  payoutId: string;
}

export function toWithdrawalRow(w: AdminWithdrawal | Withdrawal): WithdrawalRow {
  const raw = pickText(w, "status");
  const status = (raw in WITHDRAWAL_STATUS ? raw : "") as WithdrawalRow["status"];
  return {
    id: pickText(w, "id"),
    organizer: pickText(w, "organizer_name") || DASH,
    email: pickText(w, "organizer_email"),
    amount: inrOf(w.amount),
    status,
    statusLabel: status ? WITHDRAWAL_STATUS[status].label : raw ? humanize(raw) : DASH,
    tone: status ? WITHDRAWAL_STATUS[status].tone : "neutral",
    requested: dateTime(pickText(w, "requested_at")),
    processed: dateTime(pickText(w, "processed_at")),
    settled: dateTime(pickText(w, "settled_at")),
    reason: pickText(w, "failure_reason", "rejection_reason"),
    payoutId: pickText(w, "razorpay_payout_id"),
  };
}

export const REFUND_TYPE: Record<AdminPendingRefund["refund_type"], string> = {
  user_cancellation: "User cancellation",
  organizer_specific: "Organizer refund",
  organizer_bulk: "Event cancellation",
  admin: "Admin refund",
};

export interface RefundRow {
  id: string;
  order: string;
  event: string;
  organizer: string;
  buyer: string;
  type: string;
  amount: string;
  liability: string;
  reason: string;
  by: string;
  date: string;
}

export const toRefundRow = (r: AdminPendingRefund): RefundRow => ({
  id: pickText(r, "refund_request_id"),
  order: pickText(r, "order_code"),
  event: pickText(r, "event_title") || DASH,
  organizer: pickText(r, "organizer_name") || DASH,
  buyer: pickText(r, "buyer_email") || DASH,
  type: REFUND_TYPE[r.refund_type] ?? humanize(pickText(r, "refund_type")),
  amount: inrOf(r.total_refund_amount),
  liability: inrOf(r.organizer_liability),
  reason: pickText(r, "reason"),
  by: pickText(r, "initiated_by"),
  date: dateTime(pickText(r, "created_at")),
});

export interface RuleRow {
  id: string;
  min: number | null;
  max: number | null;
  percentage: number | null;
}

export const toRuleRow = (r: AdminPlatformRule): RuleRow => ({
  id: pickText(r, "id"),
  min: pickNumber(r, "min_amount"),
  max: pickNumber(r, "max_amount"),
  percentage: pickNumber(r, "percentage"),
});

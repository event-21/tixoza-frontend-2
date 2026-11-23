// Turns event API rows into what the portal renders. `AdminEventList`, `Event` and `EventDetail` are documented in the
// live schema; `admins/events/{id}`, invitations, sales-trend and checkin-stats aren't, so every read here tolerates a
// missing or differently named key.
import { EVENT_CATEGORIES } from "@/lib/validation";
import { safeHttpUrl } from "@/lib/security";

type Rec = Record<string, unknown>;

export const IST = "Asia/Kolkata";
export const CURRENCY = "INR";
/** Set by `admins/events/{id}/reject/`, which also stores the reason. */
export const REJECT_STATUS = "rejected";
/** Set by `admins/events/{id}/request-changes/`. */
export const CHANGES_STATUS = "changes_requested";
export const PENDING_STATUS = "pending_approval";

const record = (value: unknown): Rec => (value && typeof value === "object" && !Array.isArray(value) ? (value as Rec) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown) => (typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "");
const firstText = (row: Rec, ...keys: string[]) => keys.map((k) => text(row[k])).find(Boolean) ?? "";
const number = (value: unknown) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};
const firstNumber = (row: Rec, ...keys: string[]) => keys.map((k) => number(row[k])).find((n) => n !== null) ?? null;
const textList = (value: unknown) => list(value).map(text).filter(Boolean);

export const titleCase = (value: string) => value.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const count = (n: number | null | undefined) => (n === null || n === undefined ? "—" : n.toLocaleString("en-US"));
export const rupees = (n: number | null | undefined) => (n === null || n === undefined ? "—" : `₹${n.toLocaleString("en-IN")}`);

function inZone(iso: string, timeZone: string, options: Intl.DateTimeFormatOptions) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  try {
    return date.toLocaleString("en-GB", { ...options, timeZone });
  } catch {
    return date.toLocaleString("en-GB", { ...options, timeZone: IST });
  }
}

export const formatDate = (iso: string, timeZone = IST) => inZone(iso, timeZone, { day: "2-digit", month: "short", year: "numeric" }) || "—";
export const formatTime = (iso: string, timeZone = IST) => inZone(iso, timeZone, { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase() || "—";
export const formatDateTime = (iso: string, timeZone = IST) => (iso ? `${formatDate(iso, timeZone)} • ${formatTime(iso, timeZone)}` : "—");

/** Date and time inputs hold Indian wall-clock time; the API stores offsets. */
export function toIstParts(iso: string) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return { date: "", time: "" };
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}
export const fromIstParts = (date: string, time: string) => (date && time ? `${date}T${time}:00+05:30` : "");
export const toIstInput = (iso: string) => {
  const { date, time } = toIstParts(iso);
  return date ? `${date}T${time}` : "";
};
export const fromIstInput = (value: string) => (value ? `${value}:00+05:30` : "");

/** Same limits on the create form and the Media tab. */
const MAX_POSTER_BYTES = 5 * 1024 * 1024;
export function posterProblem(file: File) {
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Poster must be a JPG or PNG";
  if (file.size > MAX_POSTER_BYTES) return "Poster must be 5 MB or smaller";
  return "";
}

/* Status */

export interface StatusMeta {
  label: string;
  pill: string;
  dot: string;
}

const STATUS: Record<string, StatusMeta> = {
  published: { label: "Published", pill: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-600" },
  draft: { label: "Draft Stage", pill: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  pending_approval: { label: "Pending Review", pill: "bg-[#FFDADC] text-[#8A1C32]", dot: "bg-[#8A1C32]" },
  changes_requested: { label: "Changes Requested", pill: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  rejected: { label: "Rejected", pill: "bg-rose-50 text-rose-700", dot: "bg-rose-600" },
  unpublished: { label: "Unpublished", pill: "bg-zinc-100 text-zinc-700", dot: "bg-zinc-500" },
  cancelled: { label: "Cancelled", pill: "bg-rose-50 text-rose-700", dot: "bg-rose-600" },
  archived: { label: "Archived", pill: "bg-zinc-100 text-zinc-700", dot: "bg-zinc-400" },
};
export const EVENT_STATUSES = Object.keys(STATUS);
export const statusMeta = (status: string): StatusMeta => STATUS[status] ?? { label: status ? titleCase(status) : "Unknown", pill: "bg-zinc-100 text-zinc-700", dot: "bg-zinc-400" };

/* Events */

export interface EventRow {
  id: string;
  /** Short form of the UUID for the table badge */
  code: string;
  name: string;
  slug: string;
  tagline: string;
  image: string | null;
  organizer: string;
  organizerId: string;
  category: string;
  startAt: string;
  endAt: string;
  createdAt: string;
  date: string;
  dateNote: string;
  year: number | null;
  venue: string;
  city: string;
  location: string;
  /** null where the source has no such field: the list routes don't return sales. */
  sold: number | null;
  capacity: number | null;
  status: string;
  timezone: string;
}

export function toEventRow(raw: unknown): EventRow {
  const row = record(raw);
  const nestedVenue = record(row.venue);
  const nestedOrganizer = record(row.organizer);
  const startAt = text(row.start_at);
  const endAt = text(row.end_at);
  const timezone = text(row.timezone) || IST;
  const city = firstText(row, "city") || text(nestedVenue.city);
  const country = firstText(row, "country") || text(nestedVenue.country);
  const id = text(row.id);
  const privacy = text(row.privacy_type);
  const date = formatDate(startAt, timezone);
  return {
    id,
    code: id.slice(0, 8).toUpperCase(),
    name: firstText(row, "title", "name") || "Untitled event",
    slug: text(row.slug),
    tagline: privacy ? titleCase(privacy) : city || "Event",
    image: safeHttpUrl(text(row.image)),
    organizer: firstText(row, "organizer_name") || text(nestedOrganizer.organization_name) || "—",
    organizerId: text(nestedOrganizer.id) || (typeof row.organizer === "string" ? row.organizer : ""),
    category: text(row.category),
    startAt,
    endAt,
    createdAt: text(row.created_at),
    date,
    dateNote: startAt ? formatTime(startAt, timezone) : "",
    year: date === "—" ? null : Number(date.slice(-4)),
    venue: typeof row.venue === "string" ? row.venue.trim() : text(nestedVenue.venue),
    city,
    location: [...new Set([city, country].filter(Boolean))].join(", "),
    sold: firstNumber(row, "total_tickets_sold", "tickets_sold", "sold"),
    capacity: firstNumber(row, "capacity", "total_capacity"),
    status: text(row.status),
    timezone,
  };
}

export interface TicketRow {
  id: string;
  name: string;
  description: string;
  price: number | null;
  quantity: number | null;
  isActive: boolean;
  salesStart: string;
  salesEnd: string;
  maxPerOrder: number | null;
  /** Percentage as the API sent it: a decimal, or `{percentage, currency}`. "" when it's absent. */
  platformFee: string;
}

export function toTicketRow(raw: unknown): TicketRow {
  const row = record(raw);
  return {
    id: text(row.id),
    name: text(row.name) || "Untitled tier",
    description: text(row.description),
    price: number(row.price),
    quantity: number(row.quantity),
    isActive: row.is_active !== false,
    salesStart: text(row.sales_start),
    salesEnd: text(row.sales_end),
    maxPerOrder: number(row.max_per_order),
    platformFee: text(row.platform_fee_percentage) || text(record(row.platform_fee_percentage).percentage),
  };
}

export interface AttachmentRow {
  id: string;
  file: string | null;
  caption: string;
  order: number;
}

export interface EventDetailData extends EventRow {
  description: string;
  address: string;
  privacy: string;
  currency: string;
  isRefundable: boolean | null;
  isFeatured: boolean;
  featuredWeight: number | null;
  convenienceFee: string;
  revenue: number | null;
  views: number | null;
  visitors: number | null;
  tags: string[];
  highlights: string[];
  facilities: string[];
  policies: { title: string; body: string }[];
  attachments: AttachmentRow[];
  tickets: TicketRow[];
}

export function toEventDetail(raw: unknown): EventDetailData {
  const row = record(raw);
  const fee = row.convenience_fee;
  const attachments = list(row.attachments_data).length ? list(row.attachments_data) : list(row.attachments);
  return {
    ...toEventRow(raw),
    description: text(row.description),
    address: text(row.address) || text(record(row.venue).address),
    privacy: text(row.privacy_type) || "public",
    currency: text(row.currency) || CURRENCY,
    isRefundable: typeof row.is_refundable === "boolean" ? row.is_refundable : null,
    isFeatured: row.is_featured === true,
    featuredWeight: number(row.featured_weight),
    convenienceFee: text(fee) || text(record(fee).amount),
    revenue: firstNumber(row, "revenue", "total_revenue"),
    views: number(row.total_views),
    visitors: number(row.unique_visitors),
    tags: textList(row.tags),
    highlights: textList(row.highlights),
    facilities: textList(row.facilities),
    policies: list(row.policies)
      .map((p) => ({ title: text(record(p).title), body: text(record(p).body) }))
      .filter((p) => p.title || p.body),
    attachments: attachments
      .map((a, i) => {
        const item = record(a);
        return { id: text(item.id), file: safeHttpUrl(text(item.file)), caption: text(item.caption), order: number(item.order) ?? i };
      })
      .filter((a) => a.id)
      .sort((a, b) => a.order - b.order),
    tickets: list(row.ticket_types).map(toTicketRow),
  };
}

/* Submit for Review */

export interface ReviewFacts {
  title: string;
  category: string;
  description: string;
  startAt: string;
  endAt: string;
  venue: string;
  address: string;
  city: string;
  hasTier: boolean;
  hasPoster: boolean;
}

/** The one rule for submitting an event: the Create, Edit and Manage screens and the Events list all read it. */
export function reviewChecklist(f: ReviewFacts) {
  const datesValid = !!f.startAt && !!f.endAt && Date.parse(f.endAt) > Date.parse(f.startAt);
  return [
    { label: "Basic information", need: "basic information", done: !!(f.title.trim() && f.category && f.description.trim()) },
    { label: "Date & venue", need: "the date and venue", done: !!(datesValid && f.venue.trim() && f.address.trim() && f.city) },
    { label: "At least 1 ticket tier", need: "a ticket tier", done: f.hasTier },
    { label: "Poster uploaded", need: "a poster", done: f.hasPoster },
  ];
}

export const savedEventChecklist = (e: EventDetailData, hasTier: boolean) =>
  reviewChecklist({ title: e.name, category: e.category, description: e.description, startAt: e.startAt, endAt: e.endAt, venue: e.venue, address: e.address, city: e.city, hasTier, hasPoster: !!e.image });

export const reviewNeeds = (checklist: ReturnType<typeof reviewChecklist>) => checklist.filter((item) => !item.done).map((item) => item.need);

/* Manage tabs */

export interface InvitationRow {
  key: string;
  identity: string;
  name: string;
  status: string;
}

export function toInvitationRow(raw: unknown, index: number): InvitationRow {
  const row = record(raw);
  const identity = typeof raw === "string" ? raw.trim() : firstText(row, "identity", "email", "phone", "contact");
  return { key: text(row.id) || identity || String(index), identity, name: firstText(row, "name", "guest_name", "full_name"), status: firstText(row, "status", "state") };
}

/** Upload responses aren't documented: shows the numbers the server reports, if any. */
export function uploadSummary(raw: unknown) {
  const row = record(raw);
  if (typeof row.detail === "string") return row.detail;
  return Object.entries(row)
    .filter(([, v]) => typeof v === "number")
    .map(([k, v]) => `${titleCase(k)}: ${v}`)
    .join(" • ");
}

export interface ReviewRow {
  id: string;
  reviewer: string;
  rating: number;
  title: string;
  body: string;
  date: string;
}

export function toReviewRow(raw: unknown, index: number): ReviewRow {
  const row = record(raw);
  return {
    id: text(row.id) || String(index),
    reviewer: text(row.reviewer_name) || "Attendee",
    rating: Math.min(5, Math.max(0, number(row.rating) ?? 0)),
    title: text(row.title),
    body: text(row.body),
    date: firstText(row, "created_at", "updated_at"),
  };
}

export interface TrendPoint {
  date: string;
  tickets: number;
  revenue: number | null;
}

/** Empty when the rows aren't recognised, so the tab shows its empty state rather than a wrong chart. */
export function toSalesTrend(raw: unknown): TrendPoint[] {
  const body = record(raw);
  const rows = Array.isArray(raw) ? raw : ([body.results, body.trend, body.data, body.daily, body.sales].find(Array.isArray) ?? []);
  return (rows as unknown[]).flatMap((item) => {
    const row = record(item);
    const date = firstText(row, "date", "day", "month", "period", "label");
    const tickets = firstNumber(row, "tickets_sold", "tickets", "sold", "quantity", "count", "total");
    return date && tickets !== null ? [{ date, tickets, revenue: firstNumber(row, "revenue", "amount", "gross") }] : [];
  });
}

export function toCheckinStats(raw: unknown) {
  const row = record(raw);
  const total = firstNumber(row, "total", "total_tickets", "total_sold");
  const checkedIn = firstNumber(row, "checked_in", "checked_in_count", "checkins");
  const pending = firstNumber(row, "pending", "remaining", "not_checked_in") ?? (total !== null && checkedIn !== null ? Math.max(total - checkedIn, 0) : null);
  return { total, checkedIn, pending };
}

export interface TicketCheck {
  message: string;
  details: { label: string; value: string }[];
}

export function toTicketCheck(raw: unknown, fallback: string): TicketCheck {
  const row = record(raw);
  const ticket = record(row.ticket);
  const pick = (...keys: string[]) => firstText(row, ...keys) || firstText(ticket, ...keys);
  const details = [
    { label: "Attendee", value: pick("attendee", "buyer_name", "name") },
    { label: "Ticket type", value: pick("ticket_type_name", "ticket_name", "ticket_type") },
    { label: "Status", value: pick("status", "pass_status") },
    { label: "Checked in at", value: pick("checked_in_at", "timestamp") },
  ].filter((d) => d.value);
  return { message: firstText(row, "detail", "message") || fallback, details };
}

/* Categories */

/** What the API has seen so far plus the standard list. `current` comes first, as stored, so an edit doesn't rename it. */
export const categoryOptions = (live: string[] | undefined, current = "") => {
  const names = [...(current ? [current] : []), ...[...(live ?? []), ...EVENT_CATEGORIES].map((name) => titleCase(name.trim())).filter(Boolean)];
  const byKey = new Map<string, string>();
  for (const name of names) if (!byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name);
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
};

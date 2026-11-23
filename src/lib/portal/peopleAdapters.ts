// Maps `admins/users/*` and `organizers/me` payloads to what the portal renders. List rows are `AdminUserList` in the
// backend's schema; the detail body of `admins/users/{id}` is undocumented, so it's read defensively (gaps-people.md).
import { maskTail } from "@/lib/security";

type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row => !!value && typeof value === "object" && !Array.isArray(value);

function pickStr(row: Row, ...keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return "";
}

function pickNum(row: Row, ...keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
    if (Number.isFinite(n)) return n;
  }
  return null;
}

const pickBool = (row: Row, ...keys: string[]) => {
  for (const key of keys) if (typeof row[key] === "boolean") return row[key] as boolean;
  return null;
};

const pickRow = (row: Row, ...keys: string[]) => {
  for (const key of keys) {
    const value = row[key];
    if (isRow(value)) return value;
  }
  return null;
};

const pickList = (row: Row | null, ...keys: string[]) => {
  for (const key of keys) {
    const value = row?.[key];
    if (Array.isArray(value)) return value as unknown[];
  }
  return null;
};

/** First and last word: "Asha Mehta Rao" → "AR". */
export const initialsOf = (name: string) => {
  const words = name.split(/\s+/).filter(Boolean);
  return (
    [words[0], words.length > 1 ? words.at(-1) : undefined]
      .filter((w): w is string => !!w)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
};

/** Stable avatar colour per account. */
export const toneIndex = (id: string, tones: number) => [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % tones;

/** Short label for a row; the full id still goes in routes and search. */
export const displayId = (prefix: string, id: string) => `${prefix}-${/^\d+$/.test(id) ? id : id.slice(0, 8).toUpperCase()}`;

function money(value: unknown) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const text = String(value).trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : text;
}

export function formatDate(value: string) {
  const time = value ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? "—" : new Date(time).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const formatTime = (time: number) => new Date(time).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/* ------------------------------------------------------------------ */
/* KYC documents and payout account                                     */
/* ------------------------------------------------------------------ */

export interface KycDoc {
  id: string;
  name: string;
  reviewed: boolean;
  uploadedAt: string;
  /** Link the API gives the organizer for their own file. Unchecked: pass through safeHttpUrl. */
  file: string;
}

export function toKycDocs(list: unknown[] | null | undefined): KycDoc[] {
  return (list ?? []).filter(isRow).map((doc, i) => ({
    id: pickStr(doc, "id"),
    name: pickStr(doc, "doc_type") || `Document ${i + 1}`,
    reviewed: pickBool(doc, "reviewed") ?? false,
    uploadedAt: formatDate(pickStr(doc, "uploaded_at")),
    file: pickStr(doc, "file"),
  }));
}

export interface PayoutView {
  holder: string;
  bank: string;
  /** Only ever the masked form: the full number is dropped here. */
  account: string;
  ifsc: string;
  branch: string;
}

/** `payout_account` is untyped in the schema and some samples show a bare string, which carries nothing to display. */
export function toPayout(value: unknown): PayoutView | null {
  if (!isRow(value)) return null;
  return {
    holder: pickStr(value, "account_holder_name"),
    bank: pickStr(value, "bank_name"),
    account: maskTail(pickStr(value, "account_number")),
    ifsc: pickStr(value, "ifsc", "ifsc_code"),
    branch: pickStr(value, "branch_name"),
  };
}

/* ------------------------------------------------------------------ */
/* People                                                               */
/* ------------------------------------------------------------------ */

export interface OrganizerInfo {
  /** The organizer profile's id, which `organizers/admin/publish/` takes; not the user id. */
  profileId: string;
  organizationName: string;
  taxId: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  bio: string;
  verified: boolean;
  published: boolean | null;
  events: number | null;
  payout: PayoutView | null;
  /** "rejected", "documents_requested", … when the API says; "" otherwise. */
  kycStatus: string;
  kycRejectionReason: string;
}

export interface Person {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  city: string;
  role: string;
  joinedAt: number | null;
  registeredDate: string;
  registeredTime: string;
  registeredYear: number | null;
  lastLogin: string;
  emailVerified: boolean | null;
  bookings: number | null;
  gmv: string | null;
  eventsAttended: number | null;
  status: "active" | "suspended";
  organizer: OrganizerInfo | null;
  docs: KycDoc[];
}

function toOrganizer(profile: Row | null): OrganizerInfo | null {
  if (!profile) return null;
  return {
    profileId: pickStr(profile, "id"),
    organizationName: pickStr(profile, "organization_name", "name"),
    taxId: pickStr(profile, "tax_id"),
    phone: pickStr(profile, "phone"),
    address: pickStr(profile, "address"),
    city: pickStr(profile, "city"),
    country: pickStr(profile, "country"),
    bio: pickStr(profile, "short_bio"),
    verified: pickBool(profile, "is_verified") ?? false,
    published: pickBool(profile, "is_published"),
    events: pickNum(profile, "events_count", "total_events", "events_hosted"),
    payout: toPayout(profile.payout_account),
    kycStatus: pickStr(profile, "kyc_status").toLowerCase(),
    kycRejectionReason: pickStr(profile, "kyc_rejection_reason", "rejection_reason"),
  };
}

function statusOf(row: Row): Person["status"] {
  const active = pickBool(row, "is_active");
  if (active !== null) return active ? "active" : "suspended";
  return pickStr(row, "status").toLowerCase() === "suspended" ? "suspended" : "active";
}

export function toPerson(row: Row): Person {
  const id = pickStr(row, "id", "uuid");
  const email = pickStr(row, "email");
  const name = pickStr(row, "name", "full_name") || email || "Unnamed account";
  const profile = pickRow(row, "organizer_profile", "organizer");
  const joined = Date.parse(pickStr(row, "created_at", "date_joined"));
  const joinedAt = Number.isNaN(joined) ? null : joined;
  return {
    id,
    name,
    initials: initialsOf(name),
    email: email || "—",
    phone: pickStr(row, "phone"),
    city: pickStr(row, "city"),
    role: pickStr(row, "role").toLowerCase(),
    joinedAt,
    registeredDate: joinedAt === null ? "—" : formatDate(new Date(joinedAt).toISOString()),
    registeredTime: joinedAt === null ? "" : formatTime(joinedAt),
    registeredYear: joinedAt === null ? null : new Date(joinedAt).getFullYear(),
    lastLogin: formatDate(pickStr(row, "last_login", "last_login_at")),
    emailVerified: pickBool(row, "is_email_verified"),
    bookings: pickNum(row, "bookings_count", "total_bookings", "booking_count", "orders_count"),
    gmv: money(row.gmv ?? row.lifetime_gmv ?? row.total_spent),
    eventsAttended: pickNum(row, "events_attended"),
    status: statusOf(row),
    organizer: toOrganizer(profile),
    docs: toKycDocs(pickList(row, "verification_docs", "docs", "documents") ?? pickList(profile, "verification_docs", "docs", "documents")),
  };
}

export const toPeople = (rows: Row[]) => rows.filter(isRow).map(toPerson);

export const organizerName = (p: Person) => p.organizer?.organizationName || p.name;
/** `null` when the row has no organizer profile. A rejected KYC stays "rejected" until the organizer uploads again. */
export const verificationOf = (p: Person) => {
  if (!p.organizer) return null;
  if (p.organizer.verified) return "verified" as const;
  return p.organizer.kycStatus === "rejected" ? ("rejected" as const) : ("pending" as const);
};

/** Newest-first years present in the list, for the "Registered" filter. */
export const joinYears = (people: Person[]) => [...new Set(people.flatMap((p) => (p.registeredYear === null ? [] : [p.registeredYear])))].sort((a, b) => b - a);

/** `null` when the API sent no join dates, so the tile shows "—" instead of 0. */
export function newThisMonth(people: Person[], now = new Date()) {
  if (!people.some((p) => p.joinedAt !== null)) return null;
  return people.filter((p) => {
    if (p.joinedAt === null) return false;
    const joined = new Date(p.joinedAt);
    return joined.getFullYear() === now.getFullYear() && joined.getMonth() === now.getMonth();
  }).length;
}

export const percentOf = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "—");

export type SortKey = "recent" | "oldest" | "name";

export const PERSON_SORTERS: Record<SortKey, (a: Person, b: Person) => number> = {
  recent: (a, b) => (b.joinedAt ?? 0) - (a.joinedAt ?? 0),
  oldest: (a, b) => (a.joinedAt ?? Infinity) - (b.joinedAt ?? Infinity),
  name: (a, b) => a.name.localeCompare(b.name),
};

/** Page buttons around the current page: 1 … 4 5 6 … 20. */
export function pageWindow(page: number, pages: number): (number | "gap")[] {
  const near = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return near.flatMap((n, i) => (i > 0 && n - near[i - 1]! > 1 ? (["gap", n] as const) : [n]));
}

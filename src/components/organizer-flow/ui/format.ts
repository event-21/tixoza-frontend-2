// Display formats used across the organizer flow: ₹ with Indian grouping, "Nov 06, 2026", "7:00 PM", all in IST.
const IST = "Asia/Kolkata";

const toNumber = (value: string | number | null | undefined) => {
  const n = typeof value === "number" ? value : Number(value ?? NaN);
  return Number.isFinite(n) ? n : null;
};

/** "₹12,450.00". `whole` drops the paise ("₹12,450") for stat tiles. */
export function formatINR(value: string | number | null | undefined, { whole = false } = {}) {
  const n = toNumber(value);
  if (n === null) return "—";
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })}`;
}

export const formatCount = (value: number | null | undefined) => (value === null || value === undefined ? "—" : value.toLocaleString("en-IN"));

const valid = (iso: string | null | undefined) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "Nov 06, 2026" */
export function formatDate(iso: string | null | undefined) {
  const d = valid(iso);
  return d ? d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: IST }) : "—";
}

/** "7:00 PM" */
export function formatTime(iso: string | null | undefined) {
  const d = valid(iso);
  return d ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: IST }) : "—";
}

/** "Dec 20, 2026 · 7:00 PM" */
export const formatDateTime = (iso: string | null | undefined) => (valid(iso) ? `${formatDate(iso)} · ${formatTime(iso)}` : "—");

/** "Nov 01, 10:00 AM" (table cells where the year is implied) */
export function formatShortDateTime(iso: string | null | undefined) {
  const d = valid(iso);
  if (!d) return "—";
  return `${d.toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: IST })}, ${formatTime(iso)}`;
}

/** "12/28/2026" */
export function formatNumericDate(iso: string | null | undefined) {
  const d = valid(iso);
  return d ? d.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric", timeZone: IST }) : "—";
}

/** "2 min ago" for the wizard's auto-save note. */
export function timeAgo(date: Date | null, now = Date.now()) {
  if (!date) return "";
  const s = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} hr ago` : `${Math.round(h / 24)} d ago`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

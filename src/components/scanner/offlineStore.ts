// What the gate scanner keeps on the device for when the network drops: ticket uuids and scan times, nothing about the
// attendee. The token stays in sessionStorage (lib/api/scanner); the queue must outlive a closed tab, so it can't.
import type { OfflineScan } from "@/lib/api/scanner";
import { uuidSchema } from "@/lib/validation";

const QUEUE = "tixoza-scanner-queue";
const DATASET = "tixoza-scanner-dataset";

const read = (key: string): unknown => {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

const write = (key: string, value: unknown) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the scanner keeps working online.
  }
};

const isUuid = (v: unknown): v is string => uuidSchema.safeParse(v).success;

/** Damaged entries are dropped here, otherwise one of them would fail validation for the whole sync. */
export function readQueue(): OfflineScan[] {
  const data = read(QUEUE);
  if (!Array.isArray(data)) return [];
  return data.filter((s): s is OfflineScan => isUuid(s?.ticket_uuid) && typeof s?.scanned_at === "string" && !Number.isNaN(Date.parse(s.scanned_at)));
}

/** False if this ticket is already waiting to sync. */
export function enqueue(ticketUuid: string) {
  const queue = readQueue();
  if (queue.some((s) => s.ticket_uuid === ticketUuid)) return false;
  write(QUEUE, [...queue, { ticket_uuid: ticketUuid, scanned_at: new Date().toISOString() }]);
  return true;
}

export function removeFromQueue(uuids: Set<string>) {
  const left = readQueue().filter((s) => !uuids.has(s.ticket_uuid));
  write(QUEUE, left.length ? left : null);
  return left;
}

export interface OfflineDataset {
  valid: string[];
  used: string[];
  savedAt: string;
}

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => !!v && typeof v === "object" && !Array.isArray(v);

/** Keys a ticket row may carry its id under, most specific first. `id` is last: it is only trusted inside a ticket row. */
const ID_KEYS = ["ticket_uuid", "uuid", "ticket_id", "qr_code", "qr", "code", "id"];
/** A list or map whose key says it holds already-scanned tickets. */
const USED_KEY = /used|checked|scanned|redeemed|admitted/i;
/** Objects that describe something other than a ticket; their ids must never be taken for ticket ids. */
const NOT_TICKET_KEY = /^(event|scanner|organizer|organiser|venue|meta|user|owner)s?$/i;

function idOf(row: Row): string | null {
  for (const key of ID_KEYS) {
    const value = row[key];
    if (isUuid(value)) return value.toLowerCase();
  }
  // { ticket: { uuid } } and similar
  for (const key of ["ticket", "tkt"]) if (isRow(row[key])) return idOf(row[key] as Row);
  return null;
}

function isUsed(row: Row, inUsedList: boolean): boolean {
  if (inUsedList) return true;
  const status = String(row.status ?? row.state ?? "").toLowerCase();
  return (
    row.checked_in === true ||
    row.is_checked_in === true ||
    row.is_used === true ||
    row.used === true ||
    row.scanned === true ||
    (typeof row.checked_in_at === "string" && !!row.checked_in_at) ||
    (typeof row.scanned_at === "string" && !!row.scanned_at) ||
    /^(used|checked_?in|scanned|redeemed|admitted)$/.test(status)
  );
}

/**
 * The dataset body isn't documented, so every likely shape is read: a plain list, `{tickets: [...]}`,
 * `{valid: [...], used: [...]}`, `{results: [...]}`, nested `{ticket: {...}}` rows, or a `{uuid: status}` map.
 * Only ticket ids and the used flag are kept, never names or emails.
 */
function parseDataset(data: unknown) {
  const valid = new Set<string>();
  const used = new Set<string>();
  const add = (id: string, isUsedTicket: boolean) => (isUsedTicket ? used : valid).add(id);

  // `inList`: only an object that sits in a list is a ticket row; a wrapper object ({event, tickets}) is not.
  const visit = (value: unknown, usedList: boolean, depth: number, inList = false) => {
    if (depth > 4) return;
    if (typeof value === "string") {
      if (isUuid(value)) add(value.toLowerCase(), usedList);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item, usedList, depth + 1, true);
      return;
    }
    if (!isRow(value)) return;
    const id = inList ? idOf(value) : null;
    if (id) {
      add(id, isUsed(value, usedList));
      return;
    }
    for (const [key, child] of Object.entries(value)) {
      if (NOT_TICKET_KEY.test(key)) continue;
      // { "<uuid>": "used" | true | {...} }
      if (isUuid(key)) {
        const flag = typeof child === "string" ? /used|checked|scanned/i.test(child) : child === true || (isRow(child) && isUsed(child, false));
        add(key.toLowerCase(), usedList || flag);
        continue;
      }
      if (Array.isArray(child) || isRow(child)) visit(child, usedList || USED_KEY.test(key), depth + 1);
    }
  };

  visit(data, false, 0);
  for (const id of used) valid.delete(id);
  return { valid: [...valid], used: [...used] };
}

/**
 * Saves the ticket list for offline checks. Returns null when the response held no tickets: the list that was saved
 * before stays, so a bad or empty download never wipes a working offline list.
 */
export function saveDataset(data: unknown): OfflineDataset | null {
  const { valid, used } = parseDataset(data);
  if (!valid.length && !used.length) return null;
  const dataset = { valid, used, savedAt: new Date().toISOString() };
  write(DATASET, dataset);
  return dataset;
}

export function readDataset(): OfflineDataset | null {
  const data = read(DATASET) as Partial<OfflineDataset> | null;
  if (!data || !Array.isArray(data.valid) || !Array.isArray(data.used)) return null;
  return { valid: data.valid.filter(isUuid), used: data.used.filter(isUuid), savedAt: String(data.savedAt ?? "") };
}

export const clearDataset = () => write(DATASET, null);

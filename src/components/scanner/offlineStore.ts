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

const rowsOf = (data: unknown): unknown[] => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") return Object.values(data).find(Array.isArray) ?? [];
  return [];
};

/** The dataset body is undocumented and may carry names or emails, so only uuids and the used flag are kept. */
export function saveDataset(data: unknown): OfflineDataset {
  const valid: string[] = [];
  const used: string[] = [];
  for (const row of rowsOf(data)) {
    const uuid = typeof row === "string" ? row : (row as { uuid?: unknown; ticket_uuid?: unknown } | null)?.uuid ?? (row as { ticket_uuid?: unknown } | null)?.ticket_uuid;
    if (!isUuid(uuid)) continue;
    const ticket = row as { checked_in?: unknown; status?: unknown };
    (ticket.checked_in === true || ticket.status === "used" ? used : valid).push(uuid);
  }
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

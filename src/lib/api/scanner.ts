// Gate scanner app. A scanner signs in with an access code and gets its own token, kept apart from the user's JWT:
// sessionStorage only, so it ends with the tab and is never sent to any non-scan route.
import { checked, offlineScanSchema, scannerLoginSchema, uuidSchema } from "@/lib/validation";
import { ApiError, apiFetch } from "./client";

const KEY = "tixoza-scanner-token";

export function getScannerToken() {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setScannerToken(token: string | null) {
  try {
    if (token) window.sessionStorage.setItem(KEY, token);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the scanner signs in again on the next load.
  }
}

const bearer = () => {
  const token = getScannerToken();
  if (!token) throw new Error("Sign in with your access code first");
  return { bearer: token };
};

type Open = Record<string, unknown>;

/** The export gives no response body, so the token key is read defensively. */
export async function scannerLogin(input: { access_code: string }) {
  const data = await apiFetch<Open>("scan/auth/", { method: "POST", body: checked(scannerLoginSchema, input) });
  const token = [data.token, data.access, data.access_token].find((v): v is string => typeof v === "string");
  if (!token) throw new Error("The server didn't return a scanner token");
  setScannerToken(token);
  return data;
}

export interface ScanResult {
  detail: string;
  attendee?: string;
  ticket_type?: string;
  timestamp?: string;
}

export type ScanRefusalCode = "already_checked_in" | "invalid_ticket" | "voided" | "wrong_event";

/**
 * A 400 from check-in: `{ ticket_uuid: [msg] | { detail, reason, voided_at }, code }`. The generic error parser would
 * show the bare `code` for a voided ticket, so the message is read from `ticket_uuid` here.
 */
export function scanRefusal(err: ApiError): { code?: ScanRefusalCode; message: string } {
  const body = (err.body && typeof err.body === "object" ? err.body : {}) as Record<string, unknown>;
  const code = typeof body.code === "string" ? (body.code as ScanRefusalCode) : undefined;
  const field = body.ticket_uuid;
  const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);
  const message =
    (Array.isArray(field) ? text(field[0]) : undefined) ??
    (field && typeof field === "object" && !Array.isArray(field) ? text((field as { detail?: unknown }).detail) : undefined) ??
    text(body.detail) ??
    err.message;
  return { code, message };
}

/** 400 with a `code`: already_checked_in, invalid_ticket, voided (or wrong_event); read it with `scanRefusal`. */
export const scanTicket = (ticketUuid: string) =>
  apiFetch<ScanResult>("scan/ticket/check-in/", { ...bearer(), method: "POST", body: { ticket_uuid: checked(uuidSchema, ticketUuid) } });

export const getScannerProfile = () => apiFetch<Open>("scan/me/", bearer());
export const getOfflineDataset = () => apiFetch<Open | Open[]>("scan/offline-mode/dataset/", bearer());

export interface OfflineScan {
  ticket_uuid: string;
  scanned_at: string;
}

export const syncOfflineScans = (scans: OfflineScan[]) =>
  apiFetch<{ processed: number; results: { uuid: string; status: "success" | "warning" | "failed"; message?: string }[] }>("scan/offline-mode/sync/", {
    ...bearer(),
    method: "POST",
    body: checked(offlineScanSchema, scans),
  });

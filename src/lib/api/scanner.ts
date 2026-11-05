// Gate scanner app. A scanner signs in with an access code and gets its own token, kept apart from the user's JWT:
// sessionStorage only, so it ends with the tab and is never sent to any non-scan route.
import { checked, offlineScanSchema, scannerLoginSchema, uuidSchema } from "@/lib/validation";
import { apiFetch } from "./client";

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

/** 400: ticket from another event, already checked in, or voided. */
export const scanTicket = (ticketUuid: string) =>
  apiFetch<ScanResult>("scan/ticket/check-in/", { ...bearer(), method: "POST", body: { ticket_uuid: checked(uuidSchema, ticketUuid) } });

export const getScannerProfile = () => apiFetch<Open>("scan/me/", bearer());
export const getOfflineDataset = () => apiFetch<Open | Open[]>("scan/offline-mode/dataset/", bearer());

export interface OfflineScan {
  ticket_uuid: string;
  scanned_at: string;
}

export const syncOfflineScans = (scans: OfflineScan[]) =>
  apiFetch<{ processed: number; results: { uuid: string; status: "success" | "warning"; message?: string }[] }>("scan/offline-mode/sync/", {
    ...bearer(),
    method: "POST",
    body: checked(offlineScanSchema, scans),
  });

"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, CloudOff, Download, Loader2, LogOut, RefreshCcw, XCircle } from "lucide-react";
import { ApiError } from "@/lib/api/client";
import { getOfflineDataset, getScannerProfile, getScannerToken, scannerLogin, scanRefusal, scanTicket, setScannerToken, syncOfflineScans, type OfflineScan, type ScanRefusalCode } from "@/lib/api/scanner";
import { pickText, scalarTiles, shortId } from "@/lib/portal/moneyAdapters";
import { scannerLoginSchema, uuidSchema, validate } from "@/lib/validation";
import { Bone, SkeletonRegion } from "@/components/ui/skeletons";
import { CameraReader } from "./CameraReader";
import { ScannerBrand } from "./ScannerBrand";
import { clearDataset, enqueue, readDataset, readQueue, removeFromQueue, saveDataset, type OfflineDataset } from "./offlineStore";

const BUTTON = "flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold disabled:opacity-50 cursor-pointer";
const UUID_IN_TEXT = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
/** Long enough for staff to read the result before the next frame scans. */
const RESULT_MS = 2500;

const STAT_LABELS: Record<string, string> = {
  "scanned by me": "Scanned by me",
  "event total checkins": "Total check-ins",
  "total tickets sold": "Tickets sold",
  "checkin percentage": "Checked in",
};

/** The API's stat keys ("kpi_scanned_by_me") in words for gate staff. */
const statTile = ({ label, value }: { label: string; value: string }) => {
  const name = label.replace(/^kpis?\s+/i, "");
  return { label: STAT_LABELS[name.toLowerCase()] ?? name.charAt(0).toUpperCase() + name.slice(1), value: /percent/i.test(name) ? `${value}%` : value };
};

type Tone = "valid" | "already" | "wrong_event" | "voided" | "queued" | "error";

interface Result {
  tone: Tone;
  title: string;
  detail: string;
  attendee?: string;
  ticketType?: string;
}

const TONE: Record<Tone, { cls: string; icon: React.ElementType }> = {
  valid: { cls: "bg-emerald-600 text-white", icon: CheckCircle2 },
  queued: { cls: "bg-sky-700 text-white", icon: CloudOff },
  already: { cls: "bg-amber-500 text-foreground", icon: AlertTriangle },
  wrong_event: { cls: "bg-rose-700 text-white", icon: XCircle },
  voided: { cls: "bg-rose-700 text-white", icon: XCircle },
  error: { cls: "bg-zinc-800 dark:bg-[#27272a] text-white", icon: AlertTriangle },
};

/** Check-in refusals carry a `code`; the message match stays for a backend that sends none. */
function refusal(detail: string, code?: ScanRefusalCode): Result {
  if (code === "already_checked_in") return { tone: "already", title: "Already scanned", detail };
  if (code === "voided") return { tone: "voided", title: "Ticket voided", detail };
  if (code === "wrong_event") return { tone: "wrong_event", title: "Wrong event", detail };
  if (code === "invalid_ticket") return { tone: "error", title: "Not admitted", detail };
  if (/already|checked|used|scanned/i.test(detail)) return { tone: "already", title: "Already scanned", detail };
  if (/event/i.test(detail)) return { tone: "wrong_event", title: "Wrong event", detail };
  if (/void|cancel|refund/i.test(detail)) return { tone: "voided", title: "Ticket voided", detail };
  return { tone: "error", title: "Not admitted", detail };
}

const subscribeOnline = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};

const useOnline = () =>
  useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

function Login({ notice, onDone }: { notice: string; onDone: () => void }) {
  const online = useOnline();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const checked = validate(scannerLoginSchema, { access_code: code });
    if (!checked.ok) return setError(checked.errors.access_code ?? "Enter the access code");
    setError("");
    setPending(true);
    try {
      await scannerLogin(checked.data);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError && err.status < 500 ? "That access code wasn't accepted." : err instanceof Error ? err.message : "Sign-in failed. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10 font-['Roboto',sans-serif]">
      <ScannerBrand large />
      <h1 className="mt-6 text-2xl font-bold text-zinc-900">Gate Scanner</h1>
      <p className="mt-1 text-sm text-zinc-600">Enter the access code your organizer gave you.</p>
      {notice && (
        <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          {notice}
        </p>
      )}
      <form onSubmit={submit} noValidate className="mt-6 space-y-3">
        <label className="block">
          <span className="sr-only">Access code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!error}
            placeholder="ACCESS CODE"
            className="h-14 w-full rounded-xl border border-zinc-300 bg-surface px-4 text-center font-['Roboto_Mono',monospace] text-lg tracking-widest text-zinc-900 outline-none focus:border-brand-accent"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-hex-ba1a1a">
            {error}
          </p>
        )}
        {!online && <p className="text-sm text-zinc-600">You&apos;re offline. Signing in needs a connection.</p>}
        <button type="submit" disabled={pending || !online} className={`${BUTTON} w-full bg-brand-accent dark:bg-[#c73f50] text-white`}>
          {pending && <Loader2 className="size-5 animate-spin" />} Sign in
        </button>
      </form>
    </main>
  );
}

function Scanner({ onSignedOut }: { onSignedOut: (notice?: string) => void }) {
  const online = useOnline();
  const client = useQueryClient();
  const profile = useQuery({ queryKey: ["scanner", "me"], queryFn: getScannerProfile, enabled: online, retry: false });
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [checking, setChecking] = useState(false);
  // Scanner only mounts in the browser, after the token check, so these can read storage straight away.
  const [queue, setQueue] = useState<OfflineScan[]>(readQueue);
  const [dataset, setDataset] = useState<OfflineDataset | null>(readDataset);
  const [downloading, setDownloading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [warnings, setWarnings] = useState<{ uuid: string; message: string }[]>([]);
  const [leaving, setLeaving] = useState(false);
  const busy = useRef(false);
  const syncBusy = useRef(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(clearTimer.current), []);

  const expired = useCallback(() => {
    setScannerToken(null);
    onSignedOut("Your scanner session ended. Sign in again; unsynced scans are still saved on this device.");
  }, [onSignedOut]);

  useEffect(() => {
    if (profile.error instanceof ApiError && profile.error.status === 401) expired();
  }, [profile.error, expired]);

  const show = (next: Result) => {
    setResult(next);
    clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => setResult(null), RESULT_MS);
  };

  const sync = useCallback(async () => {
    const scans = readQueue();
    if (!scans.length || syncBusy.current) return;
    syncBusy.current = true;
    setSyncing(true);
    try {
      const data = await syncOfflineScans(scans);
      const results = Array.isArray(data?.results) ? data.results : [];
      // Only what the server answered for leaves the queue; anything else goes again on the next sync.
      setQueue(removeFromQueue(new Set(results.map((r) => r.uuid))));
      // "failed" = the ticket was refused (voided, wrong event); "warning" = it was already checked in.
      const warned = results
        .filter((r) => r.status === "warning" || r.status === "failed")
        .map((r) => ({ uuid: r.uuid, message: r.message ?? (r.status === "failed" ? "Not admitted" : "Already checked in") }));
      setWarnings(warned);
      toast.success(`Synced ${data?.processed ?? results.length} offline scans${warned.length ? `, ${warned.length} with warnings` : ""}`);
      void client.invalidateQueries({ queryKey: ["scanner"] });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) expired();
      else toast.error(err instanceof Error ? err.message : "Offline scans couldn't sync. They're still saved.");
    } finally {
      syncBusy.current = false;
      setSyncing(false);
    }
  }, [client, expired]);

  useEffect(() => {
    if (online) void Promise.resolve().then(sync);
  }, [online, sync]);

  const scanOffline = (uuid: string) => {
    const known = readDataset();
    if (known?.used.includes(uuid)) return show({ tone: "already", title: "Already scanned", detail: "The offline list shows this ticket as used." });
    if (known && !known.valid.includes(uuid)) return show({ tone: "wrong_event", title: "Not on the list", detail: "This ticket isn't in the offline list for this event." });
    if (!enqueue(uuid)) return show({ tone: "already", title: "Already scanned", detail: "This ticket was scanned on this device and is waiting to sync." });
    setQueue(readQueue());
    show({ tone: "queued", title: "Saved offline", detail: known ? "On the offline list. It will sync when you reconnect." : "Not checked: no offline list on this device. It will sync when you reconnect." });
  };

  const submit = async (raw: string) => {
    if (busy.current) return;
    const uuid = UUID_IN_TEXT.exec(raw)?.[0]?.toLowerCase() ?? "";
    if (!uuidSchema.safeParse(uuid).success) return show({ tone: "error", title: "Not a ticket", detail: "That isn't a valid ticket code." });
    busy.current = true;
    setChecking(true);
    try {
      if (!navigator.onLine) return scanOffline(uuid);
      const data = await scanTicket(uuid);
      show({ tone: "valid", title: "Valid ticket", detail: data.detail, attendee: data.attendee, ticketType: data.ticket_type });
      setValue("");
      void client.invalidateQueries({ queryKey: ["scanner"] });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) return expired();
        if (err.status === 400) {
          const { code, message } = scanRefusal(err);
          return show(refusal(message, code));
        }
        return show({ tone: "error", title: "Couldn't check", detail: err.message });
      }
      // Fetch failed although the browser thinks it's online: a dead venue network looks exactly like this.
      scanOffline(uuid);
    } finally {
      busy.current = false;
      setChecking(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    try {
      const saved = saveDataset(await getOfflineDataset());
      if (!saved) {
        toast.error("No tickets came back for this event, so nothing was saved. Check that tickets are sold for it, then try again.");
        return;
      }
      setDataset(saved);
      toast.success(`Saved ${saved.valid.length + saved.used.length} tickets for offline use`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) expired();
      else toast.error(err instanceof Error ? err.message : "The offline list couldn't be downloaded");
    } finally {
      setDownloading(false);
    }
  };

  const signOut = () => {
    setScannerToken(null);
    clearDataset();
    client.removeQueries({ queryKey: ["scanner"] });
    onSignedOut();
  };

  const name = pickText(profile.data, "name", "scanner.name", "scanner_name");
  const event = pickText(profile.data, "event_title", "event.title", "event_name", "scanner.event_title");
  const tiles = scalarTiles(profile.data).slice(0, 4).map(statTile);
  const profileLoading = online && profile.isPending;
  const Icon = result ? TONE[result.tone].icon : null;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md space-y-3 bg-zinc-50 px-4 pb-8 pt-4 font-['Roboto',sans-serif]">
      <div className="-mx-4 -mt-4 border-b border-rose-100 bg-hex-ffe9ee px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <ScannerBrand />
      </div>
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {profileLoading ? (
            <div className="space-y-2 py-0.5" aria-hidden="true">
              <Bone className="h-5 w-44" />
              <Bone className="h-3.5 w-24" />
            </div>
          ) : (
            <>
              <h1 className="truncate text-lg font-bold text-zinc-900">{event || "Gate Scanner"}</h1>
              <p className="truncate text-[13px] text-zinc-600">{name || (online ? "Scanner" : "Offline")}</p>
            </>
          )}
        </div>
        <button type="button" onClick={() => (queue.length ? setLeaving(true) : signOut())} className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-surface px-3 text-sm font-medium text-zinc-800 cursor-pointer">
          <LogOut className="size-4" /> Sign out
        </button>
      </header>

      {!online && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-3 text-sm font-medium text-white">
          <CloudOff className="size-4 shrink-0" /> Offline. Scans are saved on this device.
        </p>
      )}

      {profileLoading && (
        <SkeletonRegion label="Loading gate stats" className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className="h-[58px] rounded-xl" />
          ))}
        </SkeletonRegion>
      )}
      {tiles.length > 0 && (
        <section className="grid grid-cols-2 gap-2" aria-label="Gate stats">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-xl bg-surface px-3 py-2.5 shadow-sm">
              <div className="truncate text-[11px] text-zinc-600">{t.label}</div>
              <div className="text-xl font-bold text-zinc-900">{t.value}</div>
            </div>
          ))}
        </section>
      )}

      <div aria-live="assertive">
        {result && Icon && (
          <section className={`rounded-2xl px-5 py-5 ${TONE[result.tone].cls}`}>
            <div className="flex items-center gap-3">
              <Icon className="size-9 shrink-0" />
              <h2 className="text-2xl font-bold">{result.title}</h2>
            </div>
            <p className="mt-2 break-words text-sm">{result.detail}</p>
            {result.attendee && <p className="mt-2 break-words text-lg font-semibold">{result.attendee}</p>}
            {result.ticketType && <p className="break-words text-sm">{result.ticketType}</p>}
          </section>
        )}
      </div>

      <CameraReader paused={!!result || checking} onCode={(code) => void submit(code)} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit(value);
        }}
        className="flex gap-2"
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Ticket ID</span>
          <input value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" spellCheck={false} placeholder="Ticket ID" className="h-12 w-full rounded-xl border border-zinc-300 bg-surface px-3 font-['Roboto_Mono',monospace] text-sm text-zinc-900 outline-none focus:border-brand-accent" />
        </label>
        <button type="submit" disabled={checking || !value.trim()} className={`${BUTTON} shrink-0 bg-brand-accent dark:bg-[#c73f50] text-white`}>
          {checking ? <Loader2 className="size-5 animate-spin" /> : "Check"}
        </button>
      </form>

      <section className="space-y-2 rounded-xl bg-surface p-4 shadow-sm" aria-label="Offline mode">
        <h2 className="text-sm font-semibold text-zinc-900">Offline mode</h2>
        <p className="text-[13px] text-zinc-600">{dataset ? `${(dataset.valid.length + dataset.used.length).toLocaleString("en-US")} tickets saved for offline checks.` : "Download the ticket list before the network drops."}</p>
        <button type="button" onClick={download} disabled={!online || downloading} className={`${BUTTON} w-full border border-zinc-200 bg-surface text-sm text-zinc-800`}>
          {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {dataset ? "Update offline list" : "Download offline list"}
        </button>
        {queue.length > 0 && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[13px] font-medium text-zinc-900">{queue.length} {queue.length === 1 ? "scan" : "scans"} waiting to sync</span>
            <button type="button" onClick={() => void sync()} disabled={!online || syncing} className="flex h-11 items-center gap-1.5 rounded-xl bg-brand-accent dark:bg-[#c73f50] px-3 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer">
              <RefreshCcw className={`size-4 ${syncing ? "animate-spin" : ""}`} /> Sync now
            </button>
          </div>
        )}
        {warnings.length > 0 && (
          <ul className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900" aria-label="Sync warnings">
            {warnings.map((w) => (
              <li key={w.uuid} className="break-words">
                <span className="font-['Roboto_Mono',monospace]">{shortId(w.uuid)}</span>: {w.message}
              </li>
            ))}
          </ul>
        )}
      </section>

      {leaving && (
        <div role="alertdialog" aria-modal="true" aria-label="Unsynced scans" className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-4 sm:place-items-center">
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-surface p-5">
            <h2 className="text-lg font-bold text-zinc-900">{queue.length === 1 ? "1 scan hasn" : `${queue.length} scans haven`}&apos;t synced</h2>
            <p className="text-sm text-zinc-600">They stay saved on this device and sync after the next sign-in here.</p>
            <button type="button" onClick={signOut} className={`${BUTTON} w-full bg-hex-ba1a1a text-white`}>
              Sign out anyway
            </button>
            <button type="button" onClick={() => setLeaving(false)} className={`${BUTTON} w-full border border-zinc-200 text-zinc-800`}>
              Stay signed in
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

const noSubscription = () => () => {};

export function ScannerApp() {
  // null on the server: the token lives in sessionStorage. `override` is the sign-in or sign-out that just happened.
  const stored = useSyncExternalStore(
    noSubscription,
    () => !!getScannerToken(),
    () => null,
  );
  const [override, setOverride] = useState<boolean | null>(null);
  const signedIn = override ?? stored;
  const [notice, setNotice] = useState("");

  if (signedIn === null) {
    return (
      // Outline of the scanner screen (header, stat tiles, camera, manual entry) for the moment before the saved sign-in is read.
      <SkeletonRegion label="Loading scanner" className="mx-auto min-h-dvh w-full max-w-md space-y-3 bg-zinc-50 px-4 pb-8 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <Bone className="h-5 w-44" />
            <Bone className="h-3.5 w-24" />
          </div>
          <Bone className="h-11 w-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className="h-[58px] rounded-xl" />
          ))}
        </div>
        <Bone className="aspect-square w-full rounded-2xl" />
        <Bone className="h-12 w-full rounded-xl" />
      </SkeletonRegion>
    );
  }
  if (!signedIn) {
    return (
      <Login
        notice={notice}
        onDone={() => {
          setNotice("");
          setOverride(true);
        }}
      />
    );
  }
  return (
    <Scanner
      onSignedOut={(message) => {
        setNotice(message ?? "");
        setOverride(false);
      }}
    />
  );
}

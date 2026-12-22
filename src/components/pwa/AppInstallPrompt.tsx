"use client";

// "Get the TixOza app" sheet for phones. Opens a few seconds into a visit on a phone browser, with the install path
// that browser actually has: the browser's own install dialog when it offers one, step-by-step menu directions when it
// doesn't, and a link out to Chrome / Safari from in-app browsers (Instagram, Facebook…) that can't install anything.
// Never shown inside the installed app, on computers, mid-checkout, or for a week after "Not now".
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, EllipsisVertical, ExternalLink, Menu, MoreHorizontal, Share, SquarePlus, X } from "lucide-react";
import { mobileBrowser, openInChromeHref, openInSafariHref, useInstall, type MobileBrowser } from "@/lib/pwa";

const DISMISSED_AT = "tixoza-app-prompt-dismissed-at";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const OPEN_AFTER_MS = 3500;
/** Pages with their own install UI, or where a popup would get in the way of paying or signing in. */
const SKIP = [/^\/app(\/|$)/, /^\/scan/, /^\/checkout/, /^\/auth/, /^\/login/, /^\/register/, /^\/forgot-password/];

const snoozed = () => {
  try {
    const at = Number(window.localStorage.getItem(DISMISSED_AT));
    return Number.isFinite(at) && Date.now() - at < SNOOZE_MS;
  } catch {
    return false;
  }
};

type Step = React.ReactNode;
const b = (t: string) => <b className="font-semibold text-zinc-900">{t}</b>;
const icon = (I: typeof Share, label: string) => (
  <span className="mx-0.5 inline-grid size-6 place-items-center rounded-md bg-surface align-middle text-brand-accent ring-1 ring-rose-200" aria-label={label} role="img">
    <I className="size-3.5" aria-hidden="true" />
  </span>
);

/** Menu directions for browsers with no install dialog of their own (or before Chrome offers it). */
function stepsFor(browser: MobileBrowser): Step[] {
  switch (browser) {
    case "ios-safari":
      return [
        <>Tap {icon(Share, "Share")} {b("Share")} in the toolbar (on newer iPhones it&apos;s under {icon(MoreHorizontal, "More")} first)</>,
        <>Scroll down and tap {icon(SquarePlus, "Add")} {b("Add to Home Screen")}</>,
        <>Tap {b("Add")}. TixOza appears on your home screen</>,
      ];
    case "ios-chrome":
    case "ios-edge":
      return [
        <>Tap {icon(Share, "Share")} {b("Share")} in the address bar</>,
        <>Tap {icon(SquarePlus, "Add")} {b("Add to Home Screen")}</>,
        <>Tap {b("Add")}</>,
      ];
    case "ios-firefox":
      return [
        <>Tap the menu {icon(Menu, "Menu")} then {b("Share")}</>,
        <>Tap {icon(SquarePlus, "Add")} {b("Add to Home Screen")}</>,
        <>Tap {b("Add")}</>,
      ];
    case "android-samsung":
      return [<>Tap the menu {icon(Menu, "Menu")} at the bottom</>, <>Tap {b("Add page to")} → {b("Home screen")}</>, <>Tap {b("Add")}</>];
    case "android-firefox":
      return [<>Tap the menu {icon(EllipsisVertical, "Menu")}</>, <>Tap {b("Add app to Home screen")} (or {b("Install")})</>, <>Tap {b("Add")}</>];
    case "android-edge":
      return [<>Tap the menu {icon(MoreHorizontal, "Menu")} at the bottom</>, <>Tap {b("Add to phone")}</>, <>Tap {b("Install")}</>];
    case "android-chrome":
    case "android-opera":
    case "android-other":
      return [<>Tap the menu {icon(EllipsisVertical, "Menu")} at the top right</>, <>Tap {b("Add to Home screen")} (or {b("Install app")})</>, <>Tap {b("Install")}</>];
    default:
      return [];
  }
}

export function AppInstallPrompt() {
  const pathname = usePathname();
  const { state, install } = useInstall();
  const [browser, setBrowser] = useState<MobileBrowser | null>(null);
  const [open, setOpen] = useState(false);
  const [declined, setDeclined] = useState(false);

  const skipHere = SKIP.some((r) => r.test(pathname ?? ""));
  const eligible = state !== "unknown" && state !== "installed" && !skipHere;

  // Decide once per visit, a few seconds in, so it never lands on top of the first paint.
  useEffect(() => {
    if (!eligible || open) return;
    const t = window.setTimeout(() => {
      const found = mobileBrowser();
      if (!found || snoozed()) return;
      setBrowser(found);
      setOpen(true);
    }, OPEN_AFTER_MS);
    return () => window.clearTimeout(t);
  }, [eligible, open]);

  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(DISMISSED_AT, String(Date.now()));
    } catch {
      // Storage blocked: it may show again next visit.
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Installed (or moved to a page that skips it) while open.
  if (!open || !browser || state === "installed" || skipHere) return null;

  const inApp = browser === "ios-inapp" || browser === "android-inapp";
  const isAndroid = browser.startsWith("android");
  const canPrompt = state === "ready";
  const steps = stepsFor(browser);
  /** Browsers that can't install (or Firefox, which often can't) get a one-tap hop to the one that can. */
  const handoff = inApp || browser === "android-firefox" || browser === "android-other" || browser === "ios-other"
    ? isAndroid
      ? { href: openInChromeHref(), label: "Open in Chrome" }
      : { href: openInSafariHref(), label: "Open in Safari" }
    : null;

  const runInstall = async () => {
    const ok = await install();
    if (ok) setOpen(false);
    else setDeclined(true);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center lg:hidden print:hidden font-['Roboto',sans-serif]">
      <button type="button" aria-label="Close" tabIndex={-1} onClick={close} data-no-press className="absolute inset-0 bg-black/45 animate-fade-in" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-install-title"
        className="relative w-full max-w-md rounded-t-[28px] bg-surface px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-20px_50px_-20px_rgba(66,24,36,0.45)] animate-sheet-up"
      >
        <span className="mx-auto block h-1 w-10 rounded-full bg-zinc-200" aria-hidden="true" />
        <button type="button" onClick={close} aria-label="Not now" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-zinc-500 hover:bg-zinc-100 cursor-pointer">
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="mt-3 flex items-center gap-3.5">
          <Image src="/icons/tixoza-192.png" alt="" width={56} height={56} className="size-14 shrink-0 rounded-2xl shadow-[0_8px_20px_-8px_rgba(199,63,80,0.6)]" />
          <div className="min-w-0 pr-8">
            <h2 id="app-install-title" className="text-lg font-bold leading-6 text-zinc-900">Get the TixOza app</h2>
            <p className="mt-0.5 text-[13px] leading-5 text-zinc-600">Tickets one tap away, full screen, and works offline. No app store needed.</p>
          </div>
        </div>

        {canPrompt ? (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => void runInstall()}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(199,63,80,0.7)] cursor-pointer"
            >
              <Download className="size-4" aria-hidden="true" /> Install App
            </button>
            {declined && <p className="mt-2 text-center text-xs text-zinc-500">No problem. You can install it any time from the Get the App page.</p>}
          </div>
        ) : inApp ? (
          <div className="mt-5 rounded-2xl bg-blush p-4 text-[13px] leading-5 text-zinc-600">
            This app&apos;s built-in browser can&apos;t install apps. Open TixOza in {isAndroid ? "Chrome" : "Safari"} to add it to your home screen.
            <span className="mt-1 block text-xs text-zinc-500">
              Link didn&apos;t open? Tap {icon(isAndroid ? EllipsisVertical : MoreHorizontal, "Menu")} and choose {b("Open in browser")}.
            </span>
          </div>
        ) : (
          <ol className="mt-5 space-y-2.5 rounded-2xl bg-blush p-4">
            {steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-[13.5px] leading-6 text-zinc-600">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-accent dark:bg-[#c73f50] text-[11px] font-bold text-white">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        )}

        {handoff && (
          <a
            href={handoff.href}
            className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold ${
              inApp ? "bg-[linear-gradient(97deg,#421824_0%,var(--color-brand-accent)_100%)] text-white" : "border border-brand-accent bg-surface text-brand-accent"
            }`}
          >
            <ExternalLink className="size-4" aria-hidden="true" /> {handoff.label}
          </a>
        )}

        <div className="mt-3 flex items-center justify-between">
          <button type="button" onClick={close} className="h-10 px-1 text-sm font-medium text-zinc-500 cursor-pointer">
            Not now
          </button>
          <Link href="/app" onClick={() => setOpen(false)} className="h-10 inline-flex items-center px-1 text-sm font-semibold text-brand-accent">
            More about the app
          </Link>
        </div>
      </div>
    </div>
  );
}

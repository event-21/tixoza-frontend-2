"use client";

// Top banner on /scan offering to install TixOza Scanner as an app. Shown when the browser can install it, or when
// the person came from /app (?install=1). Hidden once installed, inside the installed app, or after "Not now".
import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Share, X } from "lucide-react";
import { useInstall } from "@/lib/pwa";

const DISMISSED = "tixoza-scanner-install-dismissed";
const noSubscription = () => () => {};

export function ScannerInstallBanner() {
  const { state, install } = useInstall();
  const cameFromApp = useSyncExternalStore(noSubscription, () => new URLSearchParams(window.location.search).has("install"), () => false);
  const dismissedBefore = useSyncExternalStore(
    noSubscription,
    () => {
      try {
        return window.sessionStorage.getItem(DISMISSED) === "1";
      } catch {
        return false;
      }
    },
    () => true,
  );
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || (dismissedBefore && !cameFromApp)) return null;
  if (state !== "ready" && !(cameFromApp && (state === "ios" || state === "manual"))) return null;

  const close = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISSED, "1");
    } catch {
      // Storage blocked: it just shows again next visit.
    }
  };

  return (
    <div role="region" aria-label="Install TixOza Scanner" className="mx-auto w-full max-w-md px-4 pt-3 font-['Roboto',sans-serif]">
      <div className="flex items-center gap-3 rounded-2xl border border-hex-f1e4e7 bg-surface p-3 shadow-sm">
        <Image src="/icons/scanner-192.png" alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-900">Install TixOza Scanner</p>
          {state === "ready" ? (
            <p className="text-xs text-zinc-600">Opens full screen from your home screen, and works offline at the gate.</p>
          ) : state === "ios" ? (
            <p className="flex flex-wrap items-center gap-1 text-xs text-zinc-600">
              In Safari tap <Share className="inline size-3.5" aria-label="Share" /> then <b className="font-semibold">Add to Home Screen</b>.
            </p>
          ) : (
            <p className="text-xs text-zinc-600">Open the browser menu (⋮) and choose <b className="font-semibold">Install app</b> or <b className="font-semibold">Add to Home screen</b>.</p>
          )}
        </div>
        {state === "ready" && (
          <button type="button" onClick={() => void install()} className="h-9 shrink-0 rounded-lg bg-brand-accent dark:bg-[#c73f50] px-3.5 text-sm font-semibold text-white cursor-pointer">
            Install
          </button>
        )}
        <button type="button" onClick={close} aria-label="Not now" className="grid size-9 shrink-0 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

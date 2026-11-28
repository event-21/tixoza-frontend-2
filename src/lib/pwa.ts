"use client";

// Installing TixOza / TixOza Scanner as an app (PWA).
// The browser fires `beforeinstallprompt` once, early, on a page whose manifest it accepts. It is kept here from the
// moment this module loads, so an Install button rendered later can still show the browser's own install dialog.
import { useSyncExternalStore } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    // Keep the browser's mini-bar from popping up on its own; our button asks when the person is ready.
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installedNow = true;
    notify();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Running as the installed app (opened from the home screen / app list). */
export const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);

/** iPhone / iPad: no install prompt; the person adds it from Safari's Share menu. */
export const isIos = () =>
  typeof navigator !== "undefined" && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

export type InstallState = "unknown" | "installed" | "ready" | "ios" | "manual";

const stateNow = (): InstallState => {
  if (installedNow || isStandalone()) return "installed";
  if (deferred) return "ready";
  if (isIos()) return "ios";
  return "manual";
};

/**
 * "ready": the browser can install it now (call `install()`); "ios": show the Add to Home Screen steps;
 * "manual": use the browser menu (or it's already installed and the browser won't say); "installed": open from home screen.
 */
export function useInstall() {
  const state = useSyncExternalStore(subscribe, stateNow, () => "unknown" as InstallState);
  const install = async () => {
    if (!deferred) return false;
    const prompt = deferred;
    deferred = null;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") installedNow = true;
    notify();
    return outcome === "accepted";
  };
  return { state, install };
}

/** Registers /sw.js in production builds. In development it removes any old worker, so code changes always show. */
export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production") {
    void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => void r.unregister()));
    return;
  }
  const register = () => void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}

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

/**
 * Which phone browser this is, for install instructions. In-app browsers (Instagram, Facebook, Android WebViews and
 * the like) can't install apps at all, so they get a link out to a real browser instead.
 */
export type MobileBrowser =
  | "ios-safari"
  | "ios-chrome"
  | "ios-edge"
  | "ios-firefox"
  | "ios-other"
  | "ios-inapp"
  | "android-chrome"
  | "android-samsung"
  | "android-firefox"
  | "android-edge"
  | "android-opera"
  | "android-other"
  | "android-inapp";

const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|LinkedInApp|Snapchat|Twitter|musical_ly|TikTok|GSA\/|; wv\)/i;

/** null on a computer (or before the page runs in a browser). */
export function mobileBrowser(): MobileBrowser | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  if (isIos()) {
    if (IN_APP.test(ua)) return "ios-inapp";
    if (/CriOS/i.test(ua)) return "ios-chrome";
    if (/EdgiOS/i.test(ua)) return "ios-edge";
    if (/FxiOS/i.test(ua)) return "ios-firefox";
    if (/Safari/i.test(ua) && !/OPiOS|OPT\/|YaBrowser|DuckDuckGo/i.test(ua)) return "ios-safari";
    return "ios-other";
  }
  if (/Android/i.test(ua)) {
    if (IN_APP.test(ua)) return "android-inapp";
    if (/SamsungBrowser/i.test(ua)) return "android-samsung";
    if (/Firefox/i.test(ua)) return "android-firefox";
    if (/EdgA/i.test(ua)) return "android-edge";
    if (/OPR\/|Opera/i.test(ua)) return "android-opera";
    if (/Chrome/i.test(ua)) return "android-chrome";
    return "android-other";
  }
  return null;
}

/** Opens this same page in Chrome on Android (falls back to the default browser if Chrome isn't there). */
export function openInChromeHref() {
  const { host, pathname, search, protocol, href } = window.location;
  return `intent://${host}${pathname}${search}#Intent;scheme=${protocol.replace(":", "")};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

/** Opens this same page in Safari from another iOS app or browser (iOS 17+). */
export function openInSafariHref() {
  return `x-safari-${window.location.href}`;
}

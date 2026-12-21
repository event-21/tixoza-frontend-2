"use client";

// Thin brand-coloured bar at the top of the window while a page is loading.
// It starts the moment an internal link is clicked (or startNavigationProgress() is called before router.push)
// and finishes once the new URL has rendered.
import React, { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const START_EVENT = "tixoza:navigation-start";
/** Give up and hide the bar if a navigation never lands (aborted, error page that keeps the URL, ...). */
const SAFETY_MS = 12_000;

/** Call right before router.push / router.replace (with the same href) so code-driven navigations show the bar too. */
export function startNavigationProgress(href: string) {
  if (typeof window === "undefined") return;
  const url = new URL(href, window.location.href);
  if (url.pathname === window.location.pathname && url.search === window.location.search) return;
  window.dispatchEvent(new Event(START_EVENT));
}

/** True when clicking this anchor makes Next load another page in this tab. */
function isPageNavigation(e: MouseEvent, a: HTMLAnchorElement) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return false;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  // Same page, or only the #hash changes: nothing loads.
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

function Bar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [progress, setProgress] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const active = useRef(false);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const finish = () => {
    if (!active.current) return;
    active.current = false;
    clear();
    setProgress(100);
    timers.current.push(window.setTimeout(() => setProgress(null), 300));
  };

  // Start on link clicks and on startNavigationProgress().
  useEffect(() => {
    const start = () => {
      clear();
      active.current = true;
      setProgress(8);
      // Creep towards 90% while we wait, slowing down as it goes.
      let value = 8;
      const tick = () => {
        value += (90 - value) * 0.12;
        setProgress(value);
        timers.current.push(window.setTimeout(tick, 220));
      };
      timers.current.push(window.setTimeout(tick, 120));
      timers.current.push(window.setTimeout(finish, SAFETY_MS));
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (a instanceof HTMLAnchorElement && isPageNavigation(e, a)) start();
    };
    // Capture phase: next/link calls preventDefault() on every click (it navigates itself), so checking that flag later would hide them all.
    document.addEventListener("click", onClick, true);
    window.addEventListener(START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(START_EVENT, start);
      clear();
    };
    // finish/clear only touch refs and setState, so binding them once is fine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The new URL has rendered: complete the bar.
  useEffect(() => {
    finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search]);

  if (progress === null) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[1000] h-[3px]">
      <div
        className="h-full rounded-r-full bg-[linear-gradient(90deg,#421824_0%,var(--color-brand-accent)_100%)] shadow-[0_0_10px_rgba(199,63,80,0.6)] transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${progress}%`, opacity: progress >= 100 ? 0 : 1 }}
      />
    </div>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}

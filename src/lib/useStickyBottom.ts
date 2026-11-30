"use client";

import { useCallback } from "react";

/** iPhone/iPad, including iPadOS that reports itself as a Mac. Every iOS browser uses WebKit, so all have the bug. */
export function isIOS() {
  return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/**
 * Ref for a `fixed bottom-0` bar that keeps it on the bottom of the visible screen on iOS.
 *
 * When the iOS keyboard opens, Safari keeps the layout viewport full height and only shrinks and scrolls the
 * visual viewport, so a fixed bottom bar ends up floating in the middle of the page. This moves the bar up by the
 * gap between the two, so it sits right above the keyboard. Other browsers resize the layout viewport and need nothing.
 * A callback ref, so it also works for bars that mount later (after loading or a state change).
 * `keepPadding` leaves the bar's own bottom padding alone (for bars whose padding isn't the safe-area inset).
 */
export function useStickyBottom<T extends HTMLElement>({ keepPadding = false }: { keepPadding?: boolean } = {}) {
  return useCallback((el: T | null) => {
    const viewport = typeof window === "undefined" ? null : window.visualViewport;
    if (!el || !viewport || !isIOS()) return;

    let frame = 0;
    const place = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // Both are in layout pixels, so this also holds while the page is zoomed (which is exactly when the bar used to
        // end up mid-screen above the keyboard).
        const gap = document.documentElement.clientHeight - (viewport.offsetTop + viewport.height);
        const lifted = gap > 1;
        el.style.transform = lifted ? `translateY(${-gap}px)` : "";
        // The home-indicator inset is under the keyboard then, so drop it.
        if (!keepPadding) el.style.paddingBottom = lifted ? "10px" : "";
      });
    };

    viewport.addEventListener("resize", place);
    viewport.addEventListener("scroll", place);
    place();
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", place);
      viewport.removeEventListener("scroll", place);
      el.style.transform = "";
      if (!keepPadding) el.style.paddingBottom = "";
    };
  }, [keepPadding]);
}

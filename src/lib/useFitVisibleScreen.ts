"use client";

import { useCallback } from "react";
import { isIOS } from "./useStickyBottom";

/**
 * Ref for a `fixed inset-0` modal overlay that keeps it inside the visible screen on iOS.
 *
 * When the iOS keyboard opens, Safari doesn't shrink the layout viewport, so a full-screen overlay keeps its bottom part
 * behind the keyboard and nothing there can be scrolled into view. This pins the overlay to the visible area instead
 * (top and height of the visual viewport) and exposes that height as `--vv-height` for a scroll box inside it.
 * Other browsers already resize the viewport, so they are left alone.
 */
export function useFitVisibleScreen<T extends HTMLElement>() {
  return useCallback((el: T | null) => {
    const viewport = typeof window === "undefined" ? null : window.visualViewport;
    if (!el || !viewport || !isIOS()) return;

    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.top = `${viewport.offsetTop}px`;
        el.style.bottom = "auto";
        el.style.height = `${viewport.height}px`;
        el.style.setProperty("--vv-height", `${viewport.height}px`);
      });
    };

    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    fit();
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      for (const prop of ["top", "bottom", "height", "--vv-height"]) el.style.removeProperty(prop);
    };
  }, []);
}

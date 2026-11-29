"use client";

// Smooth tab switching, shared by every tab bar in the app:
// - useSlidingIndicator + <TabIndicator>: one pill/underline that glides to the active tab instead of jumping.
//   Until it has measured (first paint, no JS) the active tab keeps its own background, so nothing flashes.
// - <TabFade>: the tab's content fades and rises 4px when the tab changes (never on first load).
// Both stop moving for people who ask for reduced motion.
import React, { useEffect, useLayoutEffect, useState } from "react";

const ACTIVE = '[aria-selected="true"], [aria-current="page"], [data-active="true"]';

type Box = { x: number; y: number; w: number; h: number };

/**
 * Measures the active tab inside `listRef` (the element marked aria-selected / aria-current / data-active) and returns
 * the indicator's box. `ready` turns true after the first measurement: tabs drop their own active background then.
 */
export function useSlidingIndicator(listRef: React.RefObject<HTMLElement | null>, activeKey: unknown) {
  const [box, setBox] = useState<Box | null>(null);
  // The very first placement must not animate in from the corner.
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const tab = list.querySelector<HTMLElement>(ACTIVE);
      if (!tab) return setBox(null);
      setBox({ x: tab.offsetLeft, y: tab.offsetTop, w: tab.offsetWidth, h: tab.offsetHeight });
    };
    // Next frame: the new active tab has its final size by then (and no state is set during the effect itself).
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    list.querySelectorAll<HTMLElement>(":scope > *").forEach((el) => observer.observe(el));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [listRef, activeKey]);

  useEffect(() => {
    if (!box || animate) return;
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [box, animate]);

  return { ready: !!box, box, animate };
}

/** The moving pill/underline. Put it first inside the (relative) tab list; give it the active tab's background. */
export function TabIndicator({ state, className = "" }: { state: ReturnType<typeof useSlidingIndicator>; className?: string }) {
  const { box, animate } = state;
  if (!box) return null;
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-0 z-0 ${animate ? "transition-[transform,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none" : ""} ${className}`}
      style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }}
    />
  );
}

/**
 * Re-mounts its content when `tabKey` changes and plays a short fade-up. The first render shows instantly,
 * so a page load or refresh never animates.
 */
export function TabFade({ tabKey, className = "", children }: { tabKey: React.Key; className?: string; children: React.ReactNode }) {
  const [initial] = useState(tabKey);
  const [moved, setMoved] = useState(false);
  // Adjusting state while rendering (React's documented pattern): once the tab has changed, every later change animates.
  if (!moved && tabKey !== initial) setMoved(true);
  return (
    <div key={tabKey} className={`${moved || tabKey !== initial ? "animate-tab-in" : ""} ${className}`}>
      {children}
    </div>
  );
}
